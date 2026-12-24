import { ReactNode, useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Props = {
  title: string;
  description: string;
  apiPath?: string;
  emptyText?: string;
  renderItems?: (items: unknown[]) => ReactNode;
};

export function CapabilityCard({ title, description, apiPath, emptyText = 'No items available.', renderItems }: Props) {
  const [items, setItems] = useState<unknown[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!apiPath) return;

    let active = true;
    getJson<Record<string, unknown>>(apiPath)
      .then((data) => {
        if (!active) return;
        const values = Object.values(data)[0];
        setItems(Array.isArray(values) ? values : []);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(requestError instanceof Error ? requestError.message : 'Unable to load data');
      });

    return () => {
      active = false;
    };
  }, [apiPath]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {!apiPath && <p role="status">Implementation pending</p>}
        {apiPath && items === null && !error && <p role="status">Loading {title.toLowerCase()}...</p>}
        {error && <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>}
        {apiPath && items !== null && !error && items.length === 0 && <p>{emptyText}</p>}
        {apiPath && items !== null && !error && items.length > 0 && renderItems?.(items)}
      </div>
    </section>
  );
}
