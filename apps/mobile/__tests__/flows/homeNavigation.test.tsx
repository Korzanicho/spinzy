import { fireEvent, screen } from 'expo-router/testing-library';
import { englishMessages, renderSpinzyApp } from '../support/renderSpinzyApp';

describe('Home navigation', () => {
  it('shows the app name as the Home header', async () => {
    await renderSpinzyApp();
    expect(await screen.findByRole('header', { name: englishMessages.app.name })).toBeVisible();
  });

  it('shows "coming soon" for a new game and stays on Home', async () => {
    const app = await renderSpinzyApp();

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.home.newGame }));

    expect(screen.getByText(englishMessages.home.newGameComingSoon)).toBeVisible();
    expect(app.getPathname()).toBe('/');
  });

  it('opens Settings and returns to Home', async () => {
    const app = await renderSpinzyApp();

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.home.openSettings }));
    expect(app.getPathname()).toBe('/settings');
    expect(screen.getByRole('header', { name: englishMessages.settings.title })).toBeVisible();

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.settings.back }));
    expect(app.getPathname()).toBe('/');
    expect(screen.getByRole('header', { name: englishMessages.app.name })).toBeVisible();
  });

  it('returns to Home from Settings opened directly by a link', async () => {
    const app = await renderSpinzyApp('/settings');

    await fireEvent.press(screen.getByRole('button', { name: englishMessages.settings.back }));
    expect(app.getPathname()).toBe('/');
    expect(screen.getByRole('header', { name: englishMessages.app.name })).toBeVisible();
  });
});
