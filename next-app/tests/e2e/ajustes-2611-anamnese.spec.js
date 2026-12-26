const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const APPOINTMENT = {
  uuid: 'apt-anamnese-ajustes-2611',
  professional: { name: 'Lucia Ramos', specialties: [{ name: 'Ortopedia' }] },
  specialty: { name: 'Ortopedia' },
  beneficiaryMedicalReferral: { uuid: 'ref-003', createdAt: '20/05/2026' },
  cancel: true,
};

const APPOINTMENT_DETAILS = {
  date: '02/09/2026',
  from: '10:00',
};

async function seedAppointment(page) {
  await page.goto('/agendamentos');
  await esperarCarregamento(page);
  await page.evaluate(({ appointment, details }) => {
    localStorage.setItem('APPOINTMENT', JSON.stringify({
      ...appointment,
      detail: { ...details, demoMinutes: 4 },
    }));
  }, { appointment: APPOINTMENT, details: APPOINTMENT_DETAILS });
}

async function openAttendanceFlow(page) {
  await seedAppointment(page);
  await page.goto('/schedule/appointment');
  await esperarCarregamento(page);
  await page.getByTestId('teleconsulta-start-button').click();
  await expect(page.getByTestId('attendance-flow')).toBeVisible();
}

async function chooseSymptomAndConfirm(page, symptomLabel) {
  await page.getByRole('checkbox', { name: symptomLabel }).click();
  await page.getByTestId('anamnese-advance').click();
  await page.getByTestId('anamnese-confirm').click();
}

async function chooseNoMedicationAndConfirm(page) {
  await page.getByRole('radio', { name: 'Não', exact: true }).click();
  await page.getByTestId('medication-advance').click();
  await page.getByTestId('medication-confirm').click();
}

for (const [viewportName, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  test.describe(viewportName, () => {
    test.use({ viewport });

    test('fluxo completo: anamnese, medicamentos e entrar sem anexar', async ({ page }) => {
      await openAttendanceFlow(page);

      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.locator('#attendance-flow-title')).toHaveText('Iniciando Consulta Agendada');
      await expect(page.getByTestId('attendance-stepper').locator('[data-step-state]')).toHaveCount(3);

      await expect(page.getByRole('checkbox')).toHaveCount(16);
      await page.getByRole('checkbox', { name: 'Dor de cabeça' }).click();
      await page.getByRole('checkbox', { name: 'Febre' }).click();
      await expect(page.getByRole('checkbox', { name: 'Dor de cabeça' })).toHaveAttribute('aria-checked', 'true');
      await expect(page.getByRole('checkbox', { name: 'Febre' })).toHaveAttribute('aria-checked', 'true');

      await page.getByTestId('anamnese-advance').click();
      await expect(page.getByTestId('anamnese-review')).toBeVisible();
      await expect(page.getByTestId('anamnese-review-item')).toHaveCount(2);
      await expect(page.getByText('Estou sentindo')).toBeVisible();
      await expect(page.getByTestId('anamnese-confirm')).toHaveCSS('background-color', 'rgb(40, 199, 111)');
      await page.getByTestId('anamnese-confirm').click();

      await expect(page.getByTestId('medication-select')).toBeVisible();
      await expect(page.getByRole('radio')).toHaveCount(3);
      await page.getByRole('radio', { name: 'Não', exact: true }).click();
      await page.getByTestId('medication-advance').click();
      await expect(page.getByTestId('medication-review-text')).toHaveText('Não estou tomando nenhum medicamento');
      await expect(page.getByTestId('medication-confirm')).toHaveCSS('background-color', 'rgb(40, 199, 111)');
      await page.getByTestId('medication-confirm').click();

      await expect(page.getByTestId('attachment-select-step')).toBeVisible();
      await expect(page.getByTestId('attendance-stepper').locator('[data-step-state="completed"]')).toHaveCount(2);
      await expect(page.getByTestId('attendance-stepper').locator('[data-step-state="current"]')).toHaveText('3');
      await expect(page.getByTestId('attachment-enter-without-file')).toHaveText('Entrar sem anexar');
      await page.getByTestId('attachment-enter-without-file').click();

      await expect(page.getByTestId('attendance-flow')).toHaveCount(0);
      await expect(page.getByText('Sala de Teleconsulta')).toBeVisible({ timeout: 15000 });
    });
  });
}

test.describe('regras dos passos', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('as duas opções de exceção pulam direto para os medicamentos', async ({ page }) => {
    await openAttendanceFlow(page);

    await page.getByRole('checkbox', { name: 'Não tenho sintomas, busco orientação' }).click();
    await page.getByTestId('anamnese-advance').click();

    await expect(page.getByTestId('medication-select')).toBeVisible();
    await expect(page.getByTestId('anamnese-review')).toHaveCount(0);
    await expect(page.getByTestId('attendance-stepper').locator('[data-step-state="current"]')).toHaveText('2');

    await page.getByTestId('attendance-flow-close').click();
    await expect(page.getByTestId('attendance-flow')).toHaveCount(0);

    await page.getByTestId('teleconsulta-start-button').click();
    await page.getByRole('checkbox', { name: 'Outro sintoma' }).click();
    await page.getByTestId('anamnese-advance').click();

    await expect(page.getByTestId('anamnese-describe')).toBeVisible();
    await page.getByTestId('anamnese-other-textarea').fill('Dor no joelho ao subir escadas');
    await page.getByTestId('anamnese-describe-advance').click();
    await expect(page.getByText('Dor no joelho ao subir escadas')).toBeVisible();
    await page.getByTestId('anamnese-confirm').click();

    await expect(page.getByTestId('medication-select')).toBeVisible();
    await page.getByRole('radio', { name: 'Prefiro informar durante a consulta' }).click();
    await expect(page.getByTestId('medication-select')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Prefiro informar durante a consulta' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await page.getByTestId('medication-advance').click();
    await expect(page.getByTestId('medication-review')).toHaveCount(0);
    await expect(page.getByTestId('attachment-select-step')).toBeVisible();
  });

  test('Prefiro informar na anamnese também pula direto para os medicamentos', async ({ page }) => {
    await openAttendanceFlow(page);

    await page.getByRole('checkbox', { name: 'Prefiro informar durante a consulta' }).click();
    await page.getByTestId('anamnese-advance').click();

    await expect(page.getByTestId('medication-select')).toBeVisible();
    await expect(page.getByTestId('anamnese-review')).toHaveCount(0);
    await expect(page.getByTestId('attendance-stepper').locator('[data-step-state="current"]')).toHaveText('2');
  });

  test('os botões Voltar preservam as escolhas já feitas', async ({ page }) => {
    await openAttendanceFlow(page);

    await page.getByRole('checkbox', { name: 'Febre' }).click();
    await page.getByTestId('anamnese-advance').click();
    await expect(page.getByTestId('anamnese-review')).toBeVisible();

    await page.getByTestId('anamnese-back').click();
    await expect(page.getByRole('checkbox', { name: 'Febre' })).toHaveAttribute('aria-checked', 'true');

    await page.getByTestId('anamnese-advance').click();
    await page.getByTestId('anamnese-confirm').click();

    await page.getByRole('radio', { name: 'Não', exact: true }).click();
    await page.getByTestId('medication-advance').click();
    await expect(page.getByTestId('medication-review')).toBeVisible();

    await page.getByTestId('medication-review-back').click();
    await expect(page.getByRole('radio', { name: 'Não', exact: true })).toHaveAttribute('aria-checked', 'true');

    await page.getByTestId('medication-advance').click();
    await page.getByTestId('medication-confirm').click();
    await expect(page.getByTestId('attachment-select-step')).toBeVisible();

    await page.getByTestId('attachment-back').click();
    await page.getByTestId('medication-review-back').click();
    await expect(page.getByTestId('medication-select')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Não', exact: true })).toHaveAttribute('aria-checked', 'true');

    await page.getByRole('radio', { name: 'Prefiro informar durante a consulta' }).click();
    await page.getByTestId('medication-advance').click();
    await expect(page.getByTestId('attachment-select-step')).toBeVisible();

    await page.getByTestId('attachment-back').click();
    await expect(page.getByRole('radio', { name: 'Prefiro informar durante a consulta' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('medicamento Sim pede a descrição antes de confirmar', async ({ page }) => {
    await openAttendanceFlow(page);
    await chooseSymptomAndConfirm(page, 'Tosse');

    await page.getByRole('radio', { name: 'Sim', exact: true }).click();
    await page.getByTestId('medication-advance').click();

    await expect(page.getByTestId('medication-describe')).toBeVisible();
    await expect(page.getByTestId('medication-describe-advance')).toBeDisabled();
    await page.getByTestId('medication-textarea').fill('Losartana 50 mg, um comprimido pela manhã');
    await page.getByTestId('medication-describe-advance').click();

    await expect(page.getByTestId('medication-review-text')).toHaveText('Losartana 50 mg, um comprimido pela manhã');
    await page.getByTestId('medication-confirm').click();
    await expect(page.getByTestId('attachment-select-step')).toBeVisible();
  });

  test('anexar arquivo mostra o documento e o botão Entrar Agora', async ({ page }) => {
    await openAttendanceFlow(page);
    await chooseSymptomAndConfirm(page, 'Febre');
    await chooseNoMedicationAndConfirm(page);

    await page.getByTestId('attachment-choose-files').click();
    await expect(page.getByTestId('attachment-form')).toBeVisible();

    await page.getByPlaceholder('Insira um nome para o documento').fill('Resultado de exame');
    await page.locator('select.custom-select').selectOption('resultado_exame');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'exame.png',
      mimeType: 'image/png',
      buffer: Buffer.from('arquivo de teste'),
    });
    await page.getByTestId('attachment-form-submit').click();
    await expect(page.getByTestId('attachment-form-back')).toBeDisabled();

    const attachedDocument = page.getByTestId('attendance-attached-document');
    await expect(attachedDocument).toBeVisible();
    await expect(attachedDocument).toContainText('Resultado de exame');
    await expect(attachedDocument).toContainText('exame.png');
    await expect(attachedDocument).toContainText('João da Silva – Titular');
    await expect(page.getByTestId('attachment-enter-now')).toHaveText('Entrar Agora');

    await page.getByTestId('attendance-attachment-delete').click();
    await expect(page.getByTestId('attachment-delete-confirm')).toBeVisible();
    await page.getByTestId('attachment-delete-cancel').click();
    await expect(attachedDocument).toBeVisible();

    await page.getByTestId('attendance-attachment-delete').click();
    await page.getByTestId('attachment-delete-accept').click();
    await expect(attachedDocument).toHaveCount(0);
    await expect(page.getByTestId('attachment-select-step')).toBeVisible();

    await page.getByTestId('attachment-choose-files').click();
    await page.getByPlaceholder('Insira um nome para o documento').fill('Resultado de exame');
    await page.locator('select.custom-select').selectOption('resultado_exame');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'exame.png',
      mimeType: 'image/png',
      buffer: Buffer.from('arquivo de teste'),
    });
    await page.getByTestId('attachment-form-submit').click();
    await expect(page.getByTestId('attendance-attached-document')).toBeVisible();

    await page.getByTestId('attachment-enter-now').click();
    await expect(page.getByText('Sala de Teleconsulta')).toBeVisible({ timeout: 15000 });
  });

  test('o Plantão usa o mesmo fluxo e entra direto no atendimento depois dos 3 passos', async ({ page }) => {
    await page.goto('/plantao');
    await esperarCarregamento(page);

    await page.getByRole('button', { name: 'Iniciar atendimento' }).click();

    await expect(page.getByTestId('attendance-flow')).toBeVisible();
    await expect(page.locator('#attendance-flow-title')).toHaveText('Iniciando Pronto Atendimento');
    await expect(page.getByTestId('anamnese-select')).toBeVisible();

    await chooseSymptomAndConfirm(page, 'Febre');
    await chooseNoMedicationAndConfirm(page);
    await page.getByTestId('attachment-enter-without-file').click();

    await expect(page.getByTestId('attendance-flow')).toHaveCount(0);
    await expect(page.getByText('Sala de Teleconsulta')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Finalizar Pagamento' })).toHaveCount(0);
  });

  test('excluir um arquivo em Meus arquivos pede confirmação', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('meus_arquivos', JSON.stringify([{
        id: 1,
        titulo: 'Exame',
        tipo: 'resultado_exame',
        paciente: 'João da Silva – Titular',
        arquivo: { name: 'captura.png', size: 20480 },
        dataEnvio: '22/11/2026 às 00:53:02',
      }]));
    });

    await page.goto('/meus-arquivos');
    await esperarCarregamento(page);

    await expect(page.getByText('Exame', { exact: true })).toBeVisible();
    await page.getByTitle('Excluir arquivo').click();
    await expect(page.getByTestId('attachment-delete-confirm')).toBeVisible();
    await page.getByTestId('attachment-delete-cancel').click();
    await expect(page.getByText('Exame', { exact: true })).toBeVisible();

    await page.getByTitle('Excluir arquivo').click();
    await page.getByTestId('attachment-delete-accept').click();
    await expect(page.getByText('Exame', { exact: true })).toHaveCount(0);
  });
});

test.describe('Plantão no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('abre o mesmo fluxo de três passos', async ({ page }) => {
    await page.goto('/plantao');
    await esperarCarregamento(page);

    await page.getByRole('button', { name: 'Iniciar atendimento' }).click();

    await expect(page.getByTestId('attendance-flow')).toBeVisible();
    await expect(page.getByTestId('attendance-flow-title')).toHaveText('Iniciando Pronto Atendimento');
    await expect(page.getByTestId('anamnese-select')).toBeVisible();

    await page.getByTestId('attendance-flow-close').click();
    await expect(page.getByTestId('attendance-flow')).toHaveCount(0);
  });
});

test.describe('Enviar arquivos', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('o formulário compartilhado valida e ainda envia um arquivo', async ({ page }) => {
    await page.goto('/meus-arquivos');
    await esperarCarregamento(page);

    await page.getByRole('button', { name: 'Enviar novo arquivo' }).click();

    await expect(page.getByRole('heading', { name: 'Informações do Arquivo' })).toBeVisible();
    await expect(page.getByLabel('Paciente')).not.toBeEditable();
    await expect(page.getByLabel('Data de envio')).toHaveValue(/^\d{2}\/\d{2}\/\d{4}$/);

    await page.getByTestId('attachment-form-submit').click();
    await expect(page.getByText('Informe o título do documento.')).toBeVisible();

    await page.getByLabel('Título').fill('Exame de sangue');
    await page.getByLabel('Tipo de documento').selectOption('resultado_exame');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'exame.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('arquivo inválido'),
    });
    await expect(page.getByText('Formato ".txt" não é aceito.')).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      name: 'exame.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('resultado de exame'),
    });
    await page.getByTestId('attachment-form-submit').click();

    await expect(page.getByText('Exame de sangue')).toBeVisible({ timeout: 5000 });

    const storedFiles = await page.evaluate(() => JSON.parse(localStorage.getItem('meus_arquivos')));
    expect(storedFiles).toHaveLength(1);
    expect(storedFiles[0].titulo).toBe('Exame de sangue');
    expect(storedFiles[0].tipo).toBe('resultado_exame');
    expect(storedFiles[0].arquivo.name).toBe('exame.pdf');
  });
});

