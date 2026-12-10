'use client';

import { useState, useEffect } from 'react';
import type { ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { mockAppointments } from '@/data/mockData';
import {
  IconLock,
  IconFile,
  IconTrash,
  IconChevron,
  IconLink,
  IconFilter,
} from '@/components/features/meus-arquivos/icons';
import SkeletonFileRow from '@/components/features/meus-arquivos/SkeletonFileRow';
import MonthPickerField from '@/components/features/meus-arquivos/MonthPickerField';
import SkeletonScreen from '@/components/ui/SkeletonScreen';
import usePrimeiraCarga from '@/hooks/usePrimeiraCarga';
import AttachmentDeleteConfirmDialog from '@/components/features/atendimento/AttachmentDeleteConfirmDialog';
import AttachmentForm from '@/components/features/atendimento/AttachmentForm';
import { formatFileSize, getAttachmentDocumentTypeLabel } from '@/components/features/atendimento/attachmentFileRules';
import type { AttendanceAttachedDocument } from '@/components/features/atendimento/attendanceFlow.interface';
import type { Appointment } from '@/models/appointment.model';
import { IS_MOCK } from '@/constants/environment.constants';
import { MEUS_ARQUIVOS_MOBILE_FILTER_MAX_WIDTH_IN_PIXELS, MEUS_ARQUIVOS_STORAGE_KEY } from './meus-arquivos.constants';

function loadStoredFiles(): AttendanceAttachedDocument[] {
  if (typeof window === 'undefined') return [];

  try {
    const storedFiles: unknown = JSON.parse(localStorage.getItem(MEUS_ARQUIVOS_STORAGE_KEY) ?? '[]');

    if (!Array.isArray(storedFiles)) return [];

    return storedFiles as AttendanceAttachedDocument[];
  } catch {
    return [];
  }
}

function saveStoredFiles(files: AttendanceAttachedDocument[]): void {
  try {
    localStorage.setItem(MEUS_ARQUIVOS_STORAGE_KEY, JSON.stringify(files));
  } catch {
    return;
  }
}

export default function MeusArquivosPage(): ReactElement {
  const router = useRouter();
  const { user } = useAuth();

  const patientName = `${user?.name ?? 'João da Silva'} – Titular`;

  const [isFormVisible, setIsFormVisible] = useState(false);
  const primeiraCarga = usePrimeiraCarga();

  const [lastUploadedFile, setLastUploadedFile] = useState<AttendanceAttachedDocument | null>(null);
  const [isLinkPanelOpen, setIsLinkPanelOpen] = useState(false);
  const [scheduledAppointments, setScheduledAppointments] = useState<Appointment[]>([]);
  const [linkedAppointmentUuid, setLinkedAppointmentUuid] = useState<string | null>(null);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterTitle, setFilterTitle] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [hasAppliedFilter, setHasAppliedFilter] = useState(false);

  const [filePendingDeletion, setFilePendingDeletion] = useState<AttendanceAttachedDocument | null>(null);

  const [files, setFiles] = useState<AttendanceAttachedDocument[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<AttendanceAttachedDocument[]>([]);
  useEffect(() => {
    const storedFiles = loadStoredFiles();
    setFiles(storedFiles);
    setFilteredFiles(storedFiles);

    if (!IS_MOCK) return;

    setScheduledAppointments(mockAppointments.filter((appointment) => appointment.status === 'SCHEDULED'));
  }, []);

  function openForm(): void {
    setIsFormVisible(true);
  }

  function closeForm(): void {
    setIsFormVisible(false);
  }

  function handleUploaded(entry: AttendanceAttachedDocument): void {
    const updatedFiles = [entry, ...loadStoredFiles()];
    saveStoredFiles(updatedFiles);
    setFiles(updatedFiles);
    setFilteredFiles(updatedFiles);
    setLastUploadedFile(entry);
    setIsLinkPanelOpen(false);
    setLinkedAppointmentUuid(null);
    closeForm();
  }

  function deleteFile(fileId: number): void {
    const updatedFiles = loadStoredFiles().filter((file) => file.id !== fileId);
    saveStoredFiles(updatedFiles);
    setFiles(updatedFiles);
    setFilteredFiles((previousFiles) => previousFiles.filter((file) => file.id !== fileId));

    if (lastUploadedFile?.id === fileId) setLastUploadedFile(null);

    setFilePendingDeletion(null);
  }

  function confirmFileDeletion(): void {
    if (filePendingDeletion === null) return;

    deleteFile(filePendingDeletion.id);
  }

  function applyFilter(): void {
    const storedFiles = loadStoredFiles();
    const filteredResult = storedFiles.filter((file) => {
      if (filterTitle.length > 0 && !file.titulo.toLowerCase().includes(filterTitle.toLowerCase())) return false;
      if (filterDate.length === 0) return true;

      const [year, month] = filterDate.split('-');

      return file.dataEnvio.includes(`/${month}/${year}`);
    });

    setFilteredFiles(filteredResult);
    setHasAppliedFilter(true);

    if (window.innerWidth < MEUS_ARQUIVOS_MOBILE_FILTER_MAX_WIDTH_IN_PIXELS) setIsFilterOpen(false);
  }

  function confirmLink(): void {
    setLastUploadedFile(null);
    setIsLinkPanelOpen(false);
    setLinkedAppointmentUuid(null);
  }

  if (isFormVisible) {
    return (
      <div style={{ paddingBottom: '21px' }}>
        <div className="card mb-3">
          <div className="card-header" style={{ padding: '14px 20px' }}>
            <h5 className="card-title mb-0 _arquivo-card-title" style={{ fontWeight: 700 }}>
              Informações do Arquivo
            </h5>
          </div>
          <div className="card-body" style={{ padding: '24px 28px' }}>
            <AttachmentForm paciente={patientName} onCancel={closeForm} onSubmit={handleUploaded} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '21px' }}>
      <p className="text-muted mb-2" style={{ fontSize: 14 }}>
        Envie e acompanhe seus arquivos para análise médica, como resultados de exames, laudos e outros documentos de
        saúde.
      </p>

      <div className="_arquivos-security-notice">
        <strong className="_arquivos-security-notice-title">
          <span style={{ color: '#ff9f43', flexShrink: 0, display: 'flex', marginTop: 2 }}>
            <IconLock />
          </span>
          Seus arquivos são protegidos por criptografia.
        </strong>
        <ul className="_arquivos-security-notice-list">
          <li>Somente você e os médicos autorizados poderão acessá-los.</li>
          <li>
            Os arquivos enviados nesta área poderão ser excluídos por você a qualquer momento ou removidos
            automaticamente após <strong>40 dias</strong>, preservados os registros necessários ao atendimento médico.
          </li>
        </ul>
      </div>

      <button
        onClick={openForm}
        className="btn btn-primary _upload-btn"
        style={{ marginBottom: '17.5px', borderRadius: 10, fontWeight: 700, padding: '0 12px', fontSize: 15 }}
      >
        Enviar novo arquivo
      </button>

      <div
        className="card mb-2"
        style={{
          background: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)',
          border: '1px solid #e3f2fd',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        }}
      >
        <div className="card-body _filter-card-body">
          <div
            className="_filter-card-header"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
              userSelect: 'none',
              padding: '0 16px',
            }}
            onClick={() => setIsFilterOpen((isOpen) => !isOpen)}
          >
            <h6
              style={{
                margin: 0,
                fontWeight: 600,
                color: 'var(--primary, #0052ff)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <IconFilter /> Filtrar arquivos
            </h6>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#aaa', fontSize: 13 }}>
              {!isFilterOpen && 'Toque para abrir'}
              <IconChevron open={isFilterOpen} />
            </span>
          </div>
          {isFilterOpen && (
            <div style={{ padding: '0 16px 16px' }}>
              <div className="row" style={{ rowGap: '12px', alignItems: 'flex-end' }}>
                <div className="col-12 col-md-4">
                  <label
                    className="form-label"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--primary,#0052ff)',
                      marginBottom: 4,
                    }}
                  >
                    TÍTULO
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Informe o nome do documento"
                    value={filterTitle}
                    onChange={(event) => setFilterTitle(event.target.value)}
                    style={{ borderRadius: 8 }}
                  />
                </div>
                <div className="col-12 col-md-3">
                  <label
                    className="form-label"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--primary,#0052ff)',
                      marginBottom: 4,
                    }}
                  >
                    PACIENTE
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={patientName}
                    readOnly
                    style={{ borderRadius: 8, background: '#f3f2f7', cursor: 'not-allowed', color: '#6e6b7b' }}
                  />
                </div>
                <div className="col-12 col-md-3">
                  <label
                    className="form-label"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--primary,#0052ff)',
                      marginBottom: 4,
                    }}
                  >
                    DATA DE ENVIO
                  </label>
                  <MonthPickerField value={filterDate} onChange={setFilterDate} label="Data de envio" />
                </div>
                <div className="col-12 col-md-2">
                  <button
                    onClick={applyFilter}
                    className="btn btn-primary"
                    style={{ width: '100%', height: 38, borderRadius: 8, fontWeight: 700 }}
                  >
                    FILTRAR
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {lastUploadedFile !== null && (
        <div className="card mb-3" style={{ border: '1.5px solid #c3e6fd', background: '#f0f8ff' }}>
          <div className="card-body" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span style={{ color: '#0052ff' }}>
                <IconLink />
              </span>
              <span style={{ fontWeight: 700, fontSize: 14, color: '#5e5873' }}>
                Anexar este arquivo à uma consulta específica
              </span>
            </div>

            {!isLinkPanelOpen ? (
              <button
                onClick={() => setIsLinkPanelOpen(true)}
                style={{
                  background: 'none',
                  border: '1px solid #0052ff',
                  borderRadius: 20,
                  color: '#0052ff',
                  fontWeight: 600,
                  fontSize: 13,
                  padding: '6px 18px',
                  cursor: 'pointer',
                }}
              >
                Procurar minhas consultas agendadas
              </button>
            ) : scheduledAppointments.length === 0 ? (
              <div>
                <p style={{ color: '#6e6b7b', fontSize: 13, marginBottom: 10 }}>Você não possui consultas agendadas</p>
                <button
                  onClick={() => router.push('/agendamentos')}
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: 20 }}
                >
                  Agendar Agora
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {scheduledAppointments.map((appointment) => (
                  <div
                    key={appointment.uuid}
                    onClick={() =>
                      setLinkedAppointmentUuid(appointment.uuid === linkedAppointmentUuid ? null : appointment.uuid)
                    }
                    style={{
                      border: `1.5px solid ${linkedAppointmentUuid === appointment.uuid ? '#0052ff' : '#d0d0d0'}`,
                      borderRadius: 10,
                      padding: '10px 14px',
                      cursor: 'pointer',
                      background: linkedAppointmentUuid === appointment.uuid ? '#eef3ff' : '#fff',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#5e5873' }}>
                      {appointment.specialty?.name} — Dr(a). {appointment.professional?.name}
                    </div>
                    <div style={{ fontSize: 12, color: '#6e6b7b', marginTop: 2 }}>
                      {appointment.detail?.date} às {appointment.detail?.from} · {patientName}
                    </div>
                    {linkedAppointmentUuid === appointment.uuid && (
                      <div style={{ fontSize: 12, color: '#0052ff', marginTop: 4, fontWeight: 600 }}>
                        Anexar &quot;{lastUploadedFile.titulo}&quot; à esta consulta para análise médica ✓
                      </div>
                    )}
                  </div>
                ))}
                {linkedAppointmentUuid !== null && (
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ borderRadius: 20, alignSelf: 'flex-start', marginTop: 4 }}
                    onClick={confirmLink}
                  >
                    Confirmar
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ marginTop: '14px' }}>
        {primeiraCarga ? (
          <SkeletonScreen>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <SkeletonFileRow />
              <SkeletonFileRow />
            </div>
          </SkeletonScreen>
        ) : filteredFiles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '35px', color: '#b9b9c3', fontSize: 14 }}>
            {hasAppliedFilter ? 'Nenhum resultado encontrado' : 'Resultados aqui'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredFiles.map((file) => (
              <div
                key={file.id}
                className="card mb-0"
                style={{ transition: 'box-shadow 0.2s' }}
                onMouseEnter={(event) => (event.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)')}
                onMouseLeave={(event) => (event.currentTarget.style.boxShadow = '')}
              >
                <div
                  className="card-body"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ color: 'var(--primary,#0052ff)', flexShrink: 0 }}>
                        <IconFile />
                      </span>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 15,
                          color: '#5e5873',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {file.titulo}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: '#6e6b7b', marginBottom: 2 }}>
                      <strong>Tipo:</strong> {getAttachmentDocumentTypeLabel(file.tipo)}
                    </div>
                    <div style={{ fontSize: 13, color: '#6e6b7b', marginBottom: 2 }}>
                      <strong>Paciente:</strong> {file.paciente}
                    </div>
                    <div style={{ fontSize: 13, color: '#6e6b7b', marginBottom: 2 }}>
                      <strong>Arquivo:</strong> {file.arquivo.name} ({formatFileSize(file.arquivo.size)})
                    </div>
                    <div style={{ fontSize: 12, color: '#b9b9c3', marginTop: 4 }}>Enviado em: {file.dataEnvio}</div>
                  </div>
                  <button
                    onClick={() => setFilePendingDeletion(file)}
                    title="Excluir arquivo"
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#ea5455',
                      padding: 6,
                      flexShrink: 0,
                    }}
                  >
                    <IconTrash />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AttachmentDeleteConfirmDialog
        isOpen={filePendingDeletion !== null}
        onCancel={() => setFilePendingDeletion(null)}
        onConfirm={confirmFileDeletion}
      />
    </div>
  );
}
