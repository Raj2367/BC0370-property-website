/** @jest-environment jsdom */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PropertyActions } from '../PropertyActions';

const mockFetch = jest.fn();
const mockRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: mockRefresh,
  }),
}));

(global as unknown as { fetch?: jest.Mock }).fetch = mockFetch;

const defaultProps = {
  id: 'prop-1',
  price: '1000',
  status: 'available' as const,
};

function mockFetchOk(data: unknown, status = 200) {
  mockFetch.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  } as Response);
}

function mockFetchFail(status: number, body: unknown) {
  mockFetch.mockResolvedValue({
    ok: false,
    status,
    json: async () => body,
  } as Response);
}

describe('PropertyActions client component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRefresh.mockResolvedValue(undefined);
    mockFetchOk({ id: 'prop-1', status: 'sold' });
  });

  it('renders demo / admin controls label', () => {
    render(<PropertyActions {...defaultProps} />);
    expect(screen.getByText('Demo / admin controls')).toBeInTheDocument();
  });

  it('renders update price form with input and submit button', () => {
    render(<PropertyActions {...defaultProps} />);
    expect(screen.getByPlaceholderText('New price')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Update price' })).toBeInTheDocument();
  });

  it('renders mark as sold button for available properties', () => {
    render(<PropertyActions {...defaultProps} />);
    expect(screen.getByRole('button', { name: 'Mark as sold' })).toBeInTheDocument();
  });

  it('does not render mark as sold button for sold properties', () => {
    render(<PropertyActions {...defaultProps} status="sold" />);
    expect(screen.queryByRole('button', { name: 'Mark as sold' })).not.toBeInTheDocument();
  });

  it('updating price sends correct PATCH request', async () => {
    render(<PropertyActions {...defaultProps} />);

    const input = screen.getByPlaceholderText('New price');
    fireEvent.change(input, { target: { value: '1500' } });

    fireEvent.click(screen.getByRole('button', { name: 'Update price' }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/properties/prop-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: 1500 }),
      });
    });
  });

  it('marking as sold sends correct PATCH request', async () => {
    render(<PropertyActions {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mark as sold' }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/properties/prop-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'sold' }),
      });
    });
  });

  it('invalid prices do not trigger a request', async () => {
    render(<PropertyActions {...defaultProps} />);

    const input = screen.getByPlaceholderText('New price');
    fireEvent.change(input, { target: { value: '-50' } });

    fireEvent.click(screen.getByRole('button', { name: 'Update price' }));

    await waitFor(() => {
      expect(mockFetch).not.toHaveBeenCalled();
    });

    expect(screen.getByText('Price must be a positive number.')).toBeInTheDocument();
  });

  it('empty price does not trigger a request', async () => {
    render(<PropertyActions {...defaultProps} />);

    const input = screen.getByPlaceholderText('New price');
    fireEvent.change(input, { target: { value: '' } });

    fireEvent.click(screen.getByRole('button', { name: 'Update price' }));

    await waitFor(() => {
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  it('successful price update calls router.refresh', async () => {
    render(<PropertyActions {...defaultProps} />);

    const input = screen.getByPlaceholderText('New price');
    fireEvent.change(input, { target: { value: '2000' } });

    fireEvent.click(screen.getByRole('button', { name: 'Update price' }));

    await waitFor(() => {
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it('successful mark as sold calls router.refresh', async () => {
    render(<PropertyActions {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mark as sold' }));

    await waitFor(() => {
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it('failed API response displays an error', async () => {
    mockFetchFail(404, { error: 'Property not found' });

    render(<PropertyActions {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mark as sold' }));

    await waitFor(() => {
      expect(screen.getByText('Property not found')).toBeInTheDocument();
    });
  });

  it('network error displays a generic error message', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    render(<PropertyActions {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mark as sold' }));

    await waitFor(() => {
      expect(screen.getByText('Failed to mark as sold.')).toBeInTheDocument();
    });
  });

  it('update price button is disabled during an ongoing request', async () => {
    let resolveFetch: (value: Response) => void = () => {
      // noop
    };
    mockFetch.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );

    render(<PropertyActions {...defaultProps} />);

    const input = screen.getByPlaceholderText('New price');
    fireEvent.change(input, { target: { value: '3000' } });

    fireEvent.click(screen.getByRole('button', { name: 'Update price' }));

    // Button should be disabled while request is pending
    const updateButton = screen.getByRole('button', { name: 'Updating…' });
    expect(updateButton).toBeDisabled();

    resolveFetch({
      ok: true,
      status: 200,
      json: async () => ({ id: 'prop-1', price: '3000' }),
    } as Response);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Update price' })).not.toBeDisabled();
    });
  });

  it('mark as sold button is disabled during an ongoing request', async () => {
    let resolveFetch: (value: Response) => void = () => {
      // noop
    };
    mockFetch.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );

    render(<PropertyActions {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mark as sold' }));

    // Button should be disabled while request is pending
    const soldButton = screen.getByRole('button', { name: 'Selling…' });
    expect(soldButton).toBeDisabled();

    resolveFetch({
      ok: true,
      status: 200,
      json: async () => ({ id: 'prop-1', status: 'sold' }),
    } as Response);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Mark as sold' })).not.toBeDisabled();
    });
  });
});
