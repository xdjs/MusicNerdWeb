import { act, fireEvent, render, screen } from '@testing-library/react';
import NewApiKey from '../NewApiKey';

const created = { key: 'nerd_sk_x', apiKey: { id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' } };
const writeText = jest.fn();
beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
});

it('shows the new key once, with a warning that it will not be shown again', () => {
  render(<NewApiKey created={created} onDone={jest.fn()} />);
  expect(screen.getByText('nerd_sk_x')).toBeInTheDocument();
  expect(screen.getByText(/Copy it now: it won’t be shown again/)).toBeInTheDocument();
  expect(screen.getByText('Server')).toBeInTheDocument();
});

it('copies the key', async () => {
  render(<NewApiKey created={created} onDone={jest.fn()} />);
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy key' })));
  expect(writeText).toHaveBeenCalledWith('nerd_sk_x');
  expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
});

it('Done hides it', () => {
  const onDone = jest.fn();
  render(<NewApiKey created={created} onDone={onDone} />);
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(onDone).toHaveBeenCalledTimes(1);
});
