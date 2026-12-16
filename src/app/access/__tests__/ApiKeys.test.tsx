import { fireEvent, render, screen } from '@testing-library/react';
import ApiKeys from '../ApiKeys';

const keys = [
  { id: 'k2', name: 'Staging', createdAt: '2026-12-14T21:00:00.000Z' },
  { id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' },
];
let mockList: Record<string, unknown>;
let mockForm: Record<string, unknown>;
jest.mock('../useApiKeys', () => ({ useApiKeys: () => mockList }));
jest.mock('../useCreateApiKey', () => ({ useCreateApiKey: () => mockForm }));
jest.mock('../ApiKeyRow', () => ({ __esModule: true, default: ({ apiKey }: { apiKey: { name: string } }) => <li>{apiKey.name}</li> }));
jest.mock('../CreateApiKeyForm', () => ({ __esModule: true, default: () => <p>create form</p> }));
jest.mock('../NewApiKey', () => ({ __esModule: true, default: () => <p>new key</p> }));

beforeEach(() => {
  mockList = { data: keys, isLoading: false, isError: false, refetch: jest.fn() };
  mockForm = { created: null };
});

it('explains keys and links the docs', () => {
  render(<ApiKeys />);
  expect(screen.getByRole('heading', { name: 'API keys' })).toBeInTheDocument();
  expect(screen.getByText('x-api-key')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'How to use a key' })).toHaveAttribute('href', 'https://docs.musicnerd.net/authentication');
});

it('lists the keys in the order given and shows the form', () => {
  render(<ApiKeys />);
  expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['Staging', 'Server']);
  expect(screen.getByText('create form')).toBeInTheDocument();
});

it('shows the new key in place of the form', () => {
  mockForm = { created: { key: 'nerd_sk_x' } };
  render(<ApiKeys />);
  expect(screen.getByText('new key')).toBeInTheDocument();
  expect(screen.queryByText('create form')).not.toBeInTheDocument();
});

it.each([
  ['loading', { data: undefined, isLoading: true }, 'Loading API keys…'],
  ['empty', { data: [] }, 'No API keys yet.'],
])('shows the %s state', (_label, over, text) => {
  mockList = { ...mockList, ...over };
  render(<ApiKeys />);
  expect(screen.getByText(text)).toBeInTheDocument();
});

it('offers a retry when the list fails', () => {
  mockList = { ...mockList, data: undefined, isError: true };
  render(<ApiKeys />);
  expect(screen.getByText('Could not load your API keys.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(mockList.refetch).toHaveBeenCalled();
});
