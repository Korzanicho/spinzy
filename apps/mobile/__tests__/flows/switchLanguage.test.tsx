import { fireEvent, screen } from 'expo-router/testing-library';
import { setDeviceLanguages } from '../support/deviceLocales';
import { englishMessages, polishMessages, renderSpinzyApp } from '../support/renderSpinzyApp';

describe('Switching the interface language', () => {
  it('starts in the device language and switches every text to English instantly', async () => {
    setDeviceLanguages('pl');
    await renderSpinzyApp();
    expect(screen.getByRole('button', { name: polishMessages.home.newGame })).toBeVisible();

    await fireEvent.press(screen.getByRole('button', { name: polishMessages.home.openSettings }));
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }));

    expect(screen.getByRole('header', { name: englishMessages.settings.title })).toBeVisible();
    expect(screen.getByText(englishMessages.settings.language)).toBeVisible();
    expect(screen.getByRole('button', { name: englishMessages.settings.back })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'English' })).toBeSelected();

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.settings.back }));
    expect(screen.getByRole('header', { name: englishMessages.app.name })).toBeVisible();
    expect(screen.getByRole('button', { name: englishMessages.home.newGame })).toBeVisible();
    expect(screen.getByRole('button', { name: englishMessages.home.openSettings })).toBeVisible();
  });

  it('keeps the chosen language after the app restarts', async () => {
    setDeviceLanguages('pl');
    const firstLaunch = await renderSpinzyApp('/settings');
    await fireEvent.press(screen.getByRole('radio', { name: 'English' }));
    await firstLaunch.unmount();

    await renderSpinzyApp();
    expect(screen.getByRole('button', { name: englishMessages.home.newGame })).toBeVisible();
  });

  it('uses English when the device language has no dictionary', async () => {
    setDeviceLanguages('xx');
    await renderSpinzyApp();
    expect(screen.getByRole('button', { name: englishMessages.home.newGame })).toBeVisible();
  });
});
