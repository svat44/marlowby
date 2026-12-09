import type { ReactNode } from 'react';
import { ScrollProgress } from './motion';
export function PageHeader({ title, lede, note, actions, art, }: {
    title: string;
    lede: string;
    note?: string;
    actions?: ReactNode;
    art?: ReactNode;
}) {
    const copy = (<div className="page__head-copy">
      <h1 className="page__title">{title}</h1>
      <p className="page__lede">{lede}</p>
      {actions && <div className="page__actions">{actions}</div>}
      {note && <p className="page__note page__head-note">{note}</p>}
    </div>);
    return (<>
      <ScrollProgress />
      <header className={`page__head${art ? ' page__head--split' : ''}`}>
        {copy}
        {art && (<div className="page__head-art">{art}</div>)}
      </header>
    </>);
}
