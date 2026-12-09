import { useEffect } from 'react';
import { Link } from 'react-router-dom';
export default function Upcoming({ title, notFound = false }: {
    title: string;
    notFound?: boolean;
}) {
    useEffect(() => {
        document.title = `${title} · Marlowby`;
        window.scrollTo(0, 0);
        return () => {
            document.title = 'Marlowby: Explore Your City, One Box at a Time';
        };
    }, [title]);
    return (<section style={{
            minHeight: '80svh',
            display: 'grid',
            alignContent: 'center',
            gap: '1.5rem',
            padding: '8rem var(--gutter) var(--section)',
        }}>
      <h1 style={{
            fontSize: 'var(--step-display)',
            fontFamily: 'var(--font-heading)',
            wordSpacing: 'var(--display-word-space)',
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: '-0.02em',
        }}>
        {title}
      </h1>
      <p style={{ fontSize: 'var(--step-1)', color: 'var(--cream-muted)', maxWidth: '36ch' }}>
        {notFound ? 'This street doesn’t exist yet.' : 'Plans and sign-up are on their way.'}
      </p>
      <p>
        <Link to="/" className="btn btn--ghost">
          Back to the homepage
        </Link>
      </p>
    </section>);
}
