import { motion, useScroll, useSpring } from 'motion/react';
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export function ScrollProgress() {
    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
    return <motion.div className="kit-progress" style={{ scaleX }} aria-hidden="true"/>;
}
export function RuleList({ items }: {
    items: {
        title: string;
        body: string;
    }[];
}) {
    return (<ul className="page__rules">
      {items.map((item) => (<li key={item.title}>
          <h3>{item.title}</h3>
          <p>{item.body}</p>
        </li>))}
    </ul>);
}
