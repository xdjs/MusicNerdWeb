import { fireEvent, render, screen } from '@testing-library/react';
import CreateApiKeyForm from '../CreateApiKeyForm';

const form = (over = {}) => ({ name: '', setName: jest.fn(), canCreate: false, create: jest.fn(), isPending: false, ...over });

it('names the key, up to 100 characters', () => {
  const f = form();
  render(<CreateApiKeyForm form={f} />);
  const input = screen.getByLabelText('Key name');
  expect(input).toHaveAttribute('maxLength', '100');
  fireEvent.change(input, { target: { value: 'Server' } });
  expect(f.setName).toHaveBeenCalledWith('Server');
});

it('disables Create until there is a name', () => {
  render(<CreateApiKeyForm form={form()} />);
  expect(screen.getByRole('button', { name: 'Create key' })).toBeDisabled();
});

it('creates on submit', () => {
  const f = form({ name: 'Server', canCreate: true });
  render(<CreateApiKeyForm form={f} />);
  fireEvent.click(screen.getByRole('button', { name: 'Create key' }));
  expect(f.create).toHaveBeenCalledTimes(1);
});

it('says it is creating while pending', () => {
  render(<CreateApiKeyForm form={form({ name: 'Server', isPending: true })} />);
  expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled();
});
