const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const APPOINTMENT_DETAILS = {
  date: '02/09/2026',
  from: '10:00',
};

const APPOINTMENT = {
  uuid: 'apt-teleconsulta-ajustes-2611',
  professional: { name: 'Lucia Ramos', specialties: [{ name: 'Ortopedia' }] },
  specialty: { name: 'Ortopedia' },
  beneficiaryMedicalReferral: { uuid: 'ref-003', createdAt: '20/05/2026' },
  cancel: true,
};

const ICON_FILES = [
  'video-camera-blue.png',
  'calendar-blue.png',
  'clipboard-blue.png',
  'pen-blue.png',
  'identity-document-blue.png',
  'doctor-green.png',
];

async function openTeleconsulta(page, minutesUntilStart) {
  await page.goto('/agendamentos');
  await esperarCarregamento(page);
  await page.evaluate(({ appointment, details, minutes }) => {
    localStorage.setItem('APPOINTMENT', JSON.stringify({
      ...appointment,
      detail: { ...details, demoMinutes: minutes },
    }));
  }, { appointment: APPOINTMENT, details: APPOINTMENT_DETAILS, minutes: minutesUntilStart });
  await page.goto('/schedule/appointment');
  await esperarCarregamento(page);
}

async function expectLoadedLocalIcon(icon, fileName) {
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute('src', new RegExp(`/icons/atendimento/${fileName}$`));
  await expect.poll(() => icon.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
}

// Texts and spacing above the button follow the desktop and mobile mockups of the client's PDF (page 8).
const ENTRY_INSTRUCTION_BY_VIEWPORT = {
  desktop: { text: 'Clique no botão abaixo para iniciar seu atendimento', marginTop: '44px' },
  mobile: { text: 'Toque no botão abaixo para iniciar', marginTop: '56px' },
};

for (const [viewportName, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  test.describe(viewportName, () => {
    test.use({ viewport });

    test('fase 1 mostra instruções, contagem e botão cinza desabilitado', async ({ page }) => {
      await openTeleconsulta(page, 12);

      await expect(page.locator('.content-header-title')).toHaveText('Teleconsulta');
      await expectLoadedLocalIcon(page.getByTestId('page-title-image'), 'video-camera-blue.png');
      await expectLoadedLocalIcon(page.getByTestId('breadcrumb-image'), 'calendar-blue.png');

      const phaseOne = page.getByTestId('teleconsulta-phase-one');
      await expect(phaseOne).toBeVisible();
      await expect(page.locator('._teleconsulta-page-title')).toHaveText('Atendimento médico');
      await expect(page.locator('._teleconsulta-page-subtitle')).toHaveText(
        'Inicie seu atendimento médico online de forma segura'
      );

      const appointmentBanner = page.getByTestId('teleconsulta-appointment-banner');
      await expect(appointmentBanner).toContainText('Consulta com');
      await expect(appointmentBanner).toContainText('Dr(a). Lucia Ramos');
      await expect(appointmentBanner).toContainText('Ortopedia');
      await expect(appointmentBanner).toContainText('02/09/2026 às 10:00');
      await expectLoadedLocalIcon(page.getByTestId('teleconsulta-calendar-icon'), 'calendar-blue.png');

      await expect(phaseOne.getByText('Aproveite esse tempinho para se preparar:')).toBeVisible();
      await expectLoadedLocalIcon(page.getByTestId('teleconsulta-clipboard-icon'), 'clipboard-blue.png');

      const preparationItems = page.getByTestId('teleconsulta-preparation-item');
      await expect(preparationItems).toHaveCount(2);
      await expect(preparationItems.nth(0)).toContainText('papel e caneta');
      await expect(preparationItems.nth(1)).toContainText('documento de identificação');
      await expectLoadedLocalIcon(page.getByTestId('teleconsulta-pen-icon'), 'pen-blue.png');
      await expectLoadedLocalIcon(page.getByTestId('teleconsulta-document-icon'), 'identity-document-blue.png');

      const countdown = page.getByTestId('teleconsulta-countdown');
      await expect(countdown).toContainText('Sua consulta começa em');
      await expect(countdown.locator('strong')).toHaveText('12 minutos');
      await expect(countdown).toHaveCSS('color', 'rgb(94, 88, 115)');
      await expect(countdown.locator('strong')).toHaveCSS('color', 'rgb(40, 199, 111)');

      const startButton = page.getByTestId('teleconsulta-start-button');
      await expect(startButton).toHaveText('INICIAR ATENDIMENTO');
      await expect(startButton).toBeDisabled();
      await expect(startButton).toHaveCSS('background-color', 'rgb(155, 155, 155)');
      await expect(startButton).toHaveCSS('border-radius', '50px');

      const phaseNote = page.getByTestId('teleconsulta-phase-note');
      await expect(phaseNote).toContainText('FASE 1 – ANTES DO HORÁRIO DA CONSULTA');
      await expect(phaseNote).toContainText('o botão permanece desabilitado');
      await expect(page.getByTestId('teleconsulta-phase-icon')).toHaveAttribute('data-phase-icon', 'clock');
      await expect(page.getByRole('button', { name: /Voltar aos agendamentos/ })).toBeInViewport();
      await expect(page.getByTestId('teleconsulta-phase-two')).toHaveCount(0);
    });

    test('fase 2 mostra o médico aguardando e o botão verde habilitado', async ({ page }) => {
      await openTeleconsulta(page, 4);

      const phaseTwo = page.getByTestId('teleconsulta-phase-two');
      await expect(phaseTwo).toBeVisible();

      const doctorBanner = page.getByTestId('teleconsulta-doctor-banner');
      await expect(doctorBanner).toContainText('Dr(a). Lucia Ramos já está aguardando você');
      await expect(doctorBanner).toContainText('Estamos prontos para iniciar sua consulta');
      await expectLoadedLocalIcon(page.getByTestId('teleconsulta-doctor-icon'), 'doctor-green.png');

      const instruction = page.getByTestId('teleconsulta-instruction');
      const expectedInstruction = ENTRY_INSTRUCTION_BY_VIEWPORT[viewportName];
      await expect.poll(() => instruction.innerText()).toBe(expectedInstruction.text);
      await expect(instruction).toHaveCSS('margin-top', expectedInstruction.marginTop);

      const startButton = page.getByTestId('teleconsulta-start-button');
      await expect(startButton).toHaveText('INICIAR ATENDIMENTO');
      await expect(startButton).toBeEnabled();
      await expect(startButton).toHaveCSS('background-color', 'rgb(40, 199, 111)');

      const phaseNote = page.getByTestId('teleconsulta-phase-note');
      await expect(phaseNote).toContainText('FASE 2 – NO HORÁRIO DA CONSULTA');
      await expect(phaseNote).toContainText('o botão é habilitado para iniciar o atendimento');
      await expect(page.getByTestId('teleconsulta-phase-icon')).toHaveAttribute('data-phase-icon', 'person');
      await expect(page.getByTestId('teleconsulta-phase-one')).toHaveCount(0);
      await expect(page.getByTestId('teleconsulta-countdown')).toHaveCount(0);
    });

    test('fase 2 é alcançável entrando pelo card de 5 minutos da vitrine', async ({ page }) => {
      await page.goto('/agendamentos');
      await esperarCarregamento(page);
      await expect(page.locator('[data-testid="countdown"] >> visible=true').first())
        .toBeVisible({ timeout: 20000 });

      const card = page.locator('.card', { hasText: 'Marina Costa' });
      await card.getByRole('button', { name: 'Entrar no atendimento' }).click();

      await expect(page).toHaveURL(/\/schedule\/appointment$/);
      await expect(page.getByTestId('teleconsulta-phase-two')).toBeVisible();
      await expect(page.getByTestId('teleconsulta-doctor-banner')).toContainText(
        'Dr(a). Marina Costa já está aguardando você'
      );

      const startButton = page.getByTestId('teleconsulta-start-button');
      await expect(startButton).toBeEnabled();
      await startButton.click();
      await expect(page.getByTestId('attendance-flow')).toBeVisible();
      await page.getByTestId('attendance-flow-close').click();
    });

    test('acima de 15 minutos a tela leva de volta aos agendamentos', async ({ page }) => {
      await page.goto('/agendamentos');
      await esperarCarregamento(page);
      await page.evaluate(({ appointment, details }) => {
        localStorage.setItem('APPOINTMENT', JSON.stringify({
          ...appointment,
          detail: { ...details, demoMinutes: 30 },
        }));
      }, { appointment: APPOINTMENT, details: APPOINTMENT_DETAILS });

      await page.goto('/schedule/appointment');

      await expect(page).toHaveURL(/\/agendamentos$/, { timeout: 20000 });
    });
  });
}

test.describe('regras de liberação', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('15 minutos libera a fase 1 e 5 minutos libera a fase 2', async ({ page }) => {
    await openTeleconsulta(page, 15);

    await expect(page.getByTestId('teleconsulta-phase-one')).toBeVisible();
    await expect(page.getByTestId('teleconsulta-start-button')).toBeDisabled();

    await page.evaluate(({ appointment, details }) => {
      localStorage.setItem('APPOINTMENT', JSON.stringify({
        ...appointment,
        detail: { ...details, demoMinutes: 5 },
      }));
    }, { appointment: APPOINTMENT, details: APPOINTMENT_DETAILS });

    await page.reload();
    await esperarCarregamento(page);

    await expect(page.getByTestId('teleconsulta-phase-two')).toBeVisible();
    await expect(page.getByTestId('teleconsulta-start-button')).toBeEnabled();
  });

  test('uma data inválida não libera a fase 2', async ({ page }) => {
    await page.goto('/agendamentos');
    await esperarCarregamento(page);
    await page.evaluate(appointment => {
      localStorage.setItem('APPOINTMENT', JSON.stringify({
        ...appointment,
        detail: { date: 'data-inválida', from: '10:00', demoMinutes: 4 },
      }));
    }, APPOINTMENT);

    await page.goto('/schedule/appointment');

    await expect(page).toHaveURL(/\/agendamentos$/, { timeout: 20000 });
  });
});

test('os ícones da teleconsulta são servidos localmente', async ({ request }) => {
  for (const iconFile of ICON_FILES) {
    const response = await request.get(`/icons/atendimento/${iconFile}`);

    expect(response.status(), iconFile).toBe(200);
    expect(response.headers()['content-type'], iconFile).toContain('image/png');
    expect((await response.body()).byteLength, iconFile).toBeGreaterThan(1000);
  }
});
