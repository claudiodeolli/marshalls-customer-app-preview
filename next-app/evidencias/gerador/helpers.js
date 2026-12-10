const VALID_CPF = '529.982.247-25';

const TELECONSULTA_APPOINTMENT = {
  uuid: 'apt-evidencia-teleconsulta',
  professional: { name: 'Lucia Ramos', specialties: [{ name: 'Ortopedia' }] },
  specialty: { name: 'Ortopedia' },
  beneficiaryMedicalReferral: { uuid: 'ref-003', createdAt: '20/05/2026' },
  cancel: true,
};

async function waitForLoad(page) {
  const skeleton = page.getByTestId('page-skeleton').first();
  await skeleton.waitFor({ state: 'attached', timeout: 4000 }).catch(() => {});
  await skeleton.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(400);
}

async function settle(page, milliseconds = 700) {
  await page.waitForTimeout(milliseconds);
}

async function open(page, route) {
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  await waitForLoad(page);
}

async function openHistory(page) {
  await open(page, '/historico');
  await page.locator('.card >> visible=true').first().waitFor({ timeout: 30000 });
}

async function openSchedule(page) {
  await open(page, '/agendamentos');
  await page.locator('[data-testid="countdown"] >> visible=true').first().waitFor({ timeout: 30000 });
}

async function clickAppointmentButton(page, doctor, label) {
  await page.locator(`.card:has-text('${doctor}') button:text-is('${label}') >> visible=true`).first().click();
  await settle(page, 900);
}

async function seedRescheduledAppointment(page) {
  await page.evaluate(() => {
    localStorage.setItem('MOCK_REAGENDAMENTOS', JSON.stringify([{
      uuidOriginal: 'apt-referral-12dias',
      novoAgendamento: {
        uuid: 'apt-reagendado-suporte',
        status: 'SCHEDULED',
        professional: { name: 'Renata Alves', specialties: [{ name: 'Ortopedia' }] },
        specialty: { name: 'Ortopedia' },
        detail: { date: '01/12/2026', from: '10:00', demoMinutes: 17280 },
        beneficiaryMedicalReferral: { uuid: 'ref-003', createdAt: '20/05/2026' },
        cancel: true,
      },
    }]));
  });
  await page.reload();
  await waitForLoad(page);
  await page.locator('[data-testid="countdown"] >> visible=true').first().waitFor({ timeout: 30000 });
}

async function openTeleconsulta(page, minutesUntilStart) {
  await openSchedule(page);
  await page.evaluate(({ appointment, minutes }) => {
    localStorage.setItem('APPOINTMENT', JSON.stringify({
      ...appointment,
      detail: { date: '02/09/2026', from: '10:00', demoMinutes: minutes },
    }));
  }, { appointment: TELECONSULTA_APPOINTMENT, minutes: minutesUntilStart });
  await open(page, '/schedule/appointment');
  await page.getByTestId('teleconsulta-start-button').waitFor({ timeout: 30000 });
  await settle(page, 800);
}

async function openAttendanceFlow(page) {
  await openTeleconsulta(page, 4);
  await page.getByTestId('teleconsulta-start-button').click();
  await page.getByTestId('attendance-flow').waitFor();
  await settle(page);
}

async function confirmSymptom(page, symptom) {
  await page.getByRole('checkbox', { name: symptom }).click();
  await page.getByTestId('anamnese-advance').click();
  await page.getByTestId('anamnese-confirm').click();
  await settle(page, 400);
}

async function confirmNoMedication(page) {
  await page.getByRole('radio', { name: 'Não', exact: true }).click();
  await page.getByTestId('medication-advance').click();
  await page.getByTestId('medication-confirm').click();
  await settle(page, 400);
}

async function attachDocument(page) {
  await page.getByTestId('attachment-choose-files').click();
  await page.getByPlaceholder('Insira um nome para o documento').fill('Resultado de exame');
  await page.locator('select.custom-select').selectOption('resultado_exame');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'exame.png',
    mimeType: 'image/png',
    buffer: Buffer.from('arquivo de teste'),
  });
  await page.getByTestId('attachment-form-submit').click();
  await page.getByTestId('attendance-attached-document').waitFor();
  await settle(page);
}

async function openFamiliarPlan(page) {
  await open(page, '/minha-conta');
  await page.getByRole('button', { name: 'Gerenciar Assinatura' }).click();
  await page.getByRole('button', { name: 'Alterar Plano' }).click();
  await page.getByRole('button', { name: 'Confirmar alteração' }).click();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByText('Plano de assinatura: Familiar').waitFor();
  await settle(page, 500);
}

async function openDependentForm(page) {
  await openFamiliarPlan(page);
  await page.getByRole('button', { name: '+ Adicionar dependente' }).click();
  await page.getByTestId('dependent-form').waitFor();
  await settle(page, 500);
}

async function addDependent(page, { name, kinship, gender }) {
  await page.getByRole('button', { name: '+ Adicionar dependente' }).click();
  const form = page.getByTestId('dependent-form');
  await form.getByPlaceholder('Nome completo').fill(name);
  await form.getByPlaceholder('DD/MM/AAAA').fill('12/05/2010');
  await form.getByPlaceholder('000.000.000-00').fill(VALID_CPF);
  await form.getByTestId('parentesco-trigger').click();
  await page.getByTestId('parentesco-option').filter({ hasText: kinship }).click();
  await form.getByRole('radio', { name: gender }).check();
  await form.getByPlaceholder('email@exemplo.com').fill('dependente@exemplo.com');
  await form.locator('input[placeholder="(00) 00000-0000"]').fill('48999998888');
  await form.locator('input[placeholder="00000-000"]').fill('88000-000');
  await form.getByPlaceholder('Nome da rua').fill('Rua das Flores');
  await form.getByPlaceholder('Nº').fill('123');
  await form.getByPlaceholder('Nome do bairro').fill('Centro');
  await form.getByPlaceholder('Sua cidade').fill('Florianópolis');
  await form.getByPlaceholder('UF').fill('SC');
  await form.getByRole('button', { name: 'Confirmar dependente' }).click();
  await page.getByTestId('dependent-form').waitFor({ state: 'detached' });
}

async function scrollIntoCenter(page, selector) {
  await page.evaluate(target => {
    const element = [...document.querySelectorAll(target)].find(candidate => candidate.getBoundingClientRect().height > 0);
    element?.scrollIntoView({ block: 'center' });
  }, selector);
  await settle(page, 500);
}

module.exports = {
  waitForLoad,
  settle,
  open,
  openHistory,
  openSchedule,
  clickAppointmentButton,
  seedRescheduledAppointment,
  openTeleconsulta,
  openAttendanceFlow,
  confirmSymptom,
  confirmNoMedication,
  attachDocument,
  openFamiliarPlan,
  openDependentForm,
  addDependent,
  scrollIntoCenter,
};
