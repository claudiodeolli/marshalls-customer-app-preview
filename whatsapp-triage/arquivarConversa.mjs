// Turns the raw log of the client's chat (.state/recebidas.jsonl, written by
// fetchNewMessages.mjs) into a readable archive, one Markdown file per day,
// with both sides of the conversation and the attachments that were
// downloaded. This archive is the WhatsApp source of the request registry
// (next-app/pedidos): each request cites the day and time of a message here.
//
// Safe to run any number of times: it rebuilds the archive from the raw log.
import "dotenv/config";
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_LOG_PATH = join(__dirname, ".state", "recebidas.jsonl");
const MEDIA_FOLDERS = [join(__dirname, "tmp"), join(__dirname, "attachments")];
const ARCHIVE_DIR = process.env.WHATSAPP_ARCHIVE_DIR ?? "D:/Freela/whatsapp";
const TIME_ZONE = "America/Sao_Paulo";
const CLIENT_LABEL = "Cliente";
const OWNER_LABEL = "Cláudio";
const IGNORED_TYPES = new Set(["protocolMessage", "secretEncryptedMessage", "reactionMessage", "messageContextInfo"]);

function readMessageContent(message) {
  if (!message) return null;
  const type = Object.keys(message).find((key) => !IGNORED_TYPES.has(key));
  if (!type) return null;
  const content = message[type];
  switch (type) {
    case "conversation":
      return { kind: "texto", text: content, quoted: null };
    case "extendedTextMessage":
      return { kind: "texto", text: content.text ?? "", quoted: quotedText(content.contextInfo) };
    case "imageMessage":
      return { kind: "imagem", text: content.caption ?? "", quoted: quotedText(content.contextInfo) };
    case "videoMessage":
      return { kind: "vídeo", text: content.caption ?? "", quoted: null };
    case "audioMessage":
      return { kind: "áudio", text: "", quoted: null };
    case "documentMessage":
      return { kind: "documento", text: content.fileName ?? content.caption ?? "", quoted: null };
    case "documentWithCaptionMessage":
      return readMessageContent(content.message);
    case "contactMessage":
      return { kind: "contato", text: content.displayName ?? "", quoted: null };
    default:
      return { kind: type, text: "", quoted: null };
  }
}

function quotedText(contextInfo) {
  const quoted = contextInfo?.quotedMessage;
  if (!quoted) return null;
  const text = quoted.conversation ?? quoted.extendedTextMessage?.text ?? quoted.imageMessage?.caption ?? null;
  return text ? text.replace(/\s+/g, " ").slice(0, 120) : "(mídia)";
}

async function loadMessages() {
  const lines = (await readFile(RAW_LOG_PATH, "utf-8")).split("\n").filter(Boolean);
  const byId = new Map();
  for (const line of lines) {
    const record = JSON.parse(line);
    const content = readMessageContent(record.message);
    if (!record.id || !content || !record.messageTimestamp) continue;
    byId.set(record.id, {
      id: record.id,
      date: new Date(record.messageTimestamp * 1000),
      author: record.fromMe ? OWNER_LABEL : CLIENT_LABEL,
      ...content,
    });
  }
  return [...byId.values()].sort((a, b) => a.date - b.date);
}

async function indexMediaFiles() {
  const index = new Map();
  for (const folder of MEDIA_FOLDERS) {
    if (!existsSync(folder)) continue;
    for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const id = entry.name.replace(/\.[^.]+$/, "");
      index.set(id, join(entry.parentPath ?? entry.path, entry.name));
    }
  }
  return index;
}

function localParts(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(date).map((part) => [part.type, part.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, month: `${parts.year}-${parts.month}`, time: `${parts.hour}:${parts.minute}` };
}

async function copyAttachment(message, mediaIndex) {
  const source = mediaIndex.get(message.id);
  if (!source) return null;
  const fileName = source.split(/[\\/]/).pop();
  await mkdir(join(ARCHIVE_DIR, "anexos"), { recursive: true });
  await copyFile(source, join(ARCHIVE_DIR, "anexos", fileName));
  return `../anexos/${fileName}`;
}

async function formatLine(message, mediaIndex) {
  const { time } = localParts(message.date);
  const reply = message.quoted ? ` _(respondendo: "${message.quoted}")_` : "";
  const text = message.text.replace(/\n/g, "\n  ");
  if (message.kind === "texto") return `- **${time} ${message.author}:**${reply} ${text}`;
  const attachment = await copyAttachment(message, mediaIndex);
  const media = attachment ? `[${message.kind}](${attachment.replace(/ /g, "%20")})` : `[${message.kind}, arquivo não baixado]`;
  return `- **${time} ${message.author}:**${reply} ${media}${text ? ` ${text}` : ""}`;
}

async function writeArchive(messages, mediaIndex) {
  const days = new Map();
  for (const message of messages) {
    const { day } = localParts(message.date);
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(message);
  }
  for (const [day, dayMessages] of days) {
    const [year, month, dayOfMonth] = day.split("-");
    const lines = [`# WhatsApp com o cliente — ${dayOfMonth}/${month}/${year}`, ""];
    for (const message of dayMessages) lines.push(await formatLine(message, mediaIndex));
    const folder = join(ARCHIVE_DIR, `${year}-${month}`);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, `${day}.md`), lines.join("\n") + "\n", "utf-8");
  }
  return days.size;
}

async function main() {
  if (!existsSync(RAW_LOG_PATH)) {
    console.log("Nenhuma mensagem registrada ainda.");
    return;
  }
  const messages = await loadMessages();
  const dayCount = await writeArchive(messages, await indexMediaFiles());
  console.log(`Arquivo do WhatsApp atualizado em ${ARCHIVE_DIR}: ${messages.length} mensagens em ${dayCount} dias.`);
}

main().catch((error) => {
  console.error("Falha ao arquivar a conversa:", error);
  process.exit(1);
});
