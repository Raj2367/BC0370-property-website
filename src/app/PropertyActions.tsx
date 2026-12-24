'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface PropertyActionsProps {
  id: string;
  price: string;
  status: 'available' | 'sold';
}

export function PropertyActions({ id, price, status }: PropertyActionsProps) {
  const router = useRouter();
  const [updatingPrice, setUpdatingPrice] = useState(false);
  const [markingSold, setMarkingSold] = useState(false);
  const [newPrice, setNewPrice] = useState(price);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const clearFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  const isValidPrice = (value: string): boolean => {
    const parsed = parseFloat(value);
    return isFinite(parsed) && parsed > 0;
  };

  const handleUpdatePrice = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearFeedback();

    if (!isValidPrice(newPrice)) {
      setError('Price must be a positive number.');
      return;
    }

    setUpdatingPrice(true);
    try {
      const res = await fetch(`/api/properties/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: parseFloat(newPrice) }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errData.error || 'Failed to update price.');
        return;
      }
      setSuccess('Price updated.');
      setNewPrice('');
      await router.refresh();
    } catch {
      setError('Failed to update price.');
    } finally {
      setUpdatingPrice(false);
    }
  };

  const handleMarkSold = async () => {
    clearFeedback();
    setMarkingSold(true);
    try {
      const res = await fetch(`/api/properties/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'sold' }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errData.error || 'Failed to mark as sold.');
        return;
      }
      setSuccess('Marked as sold.');
      await router.refresh();
    } catch {
      setError('Failed to mark as sold.');
    } finally {
      setMarkingSold(false);
    }
  };

  return (
    <div className="mt-4 flex flex-col min-w-0 w-full gap-2 text-xs sm:text-sm">
      <p className="text-zinc-500 dark:text-zinc-400 truncate">Demo / admin controls</p>

      <form onSubmit={handleUpdatePrice} className="flex flex-col min-w-0 w-full gap-2">
        <input
          type="text"
          value={newPrice}
          onChange={(e) => setNewPrice(e.target.value)}
          placeholder="New price"
          disabled={updatingPrice}
          className="min-w-0 w-full box-border border border-zinc-300 dark:border-zinc-700 rounded px-2 py-1 truncate"
        />
        <button
          type="submit"
          disabled={updatingPrice}
          className="min-w-0 w-full box-border disabled:opacity-50 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-3 py-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700"
        >
          {updatingPrice ? 'Updating…' : 'Update price'}
        </button>
      </form>

      {status !== 'sold' && (
        <button
          onClick={handleMarkSold}
          disabled={markingSold}
          className="min-w-0 w-full box-border disabled:opacity-50 bg-red-100 dark:bg-red-900/30 text-red-900 dark:text-red-100 px-3 py-1 rounded hover:bg-red-200 dark:hover:bg-red-800"
        >
          {markingSold ? 'Selling…' : 'Mark as sold'}
        </button>
      )}

      {error && <p className="text-red-600 dark:text-red-400 truncate w-full">{error}</p>}
      {success && <p className="text-green-600 dark:text-green-400 truncate w-full">{success}</p>}
    </div>
  );
}
