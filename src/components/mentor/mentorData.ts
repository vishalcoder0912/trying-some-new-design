export const mentors = [
  {
    id: 'product', initial: 'P', title: 'Product practitioner', focus: 'Discovery · Strategy',
    image: '/mentors/product.svg', accent: 'product',
    description: 'Build the right thing, not just the thing right. Explore how practitioners turn ambiguous problems into clear product decisions and measurable outcomes.',
    topics: ['Customer discovery and problem framing', 'Product strategy and prioritization', 'Experiment design and decision-making'],
    session: 'Practice a discovery interview, map a problem, and turn your findings into a testable product concept.',
  },
  {
    id: 'engineering', initial: 'E', title: 'Engineering practitioner', focus: 'Systems · Delivery',
    image: '/mentors/engineering.svg', accent: 'engineering',
    description: 'Learn to make thoughtful technical trade-offs, reason about systems, and ship reliable software through practical feedback and iteration.',
    topics: ['Software architecture and system design', 'API contracts and reliable delivery', 'Code review, testing, and debugging'],
    session: 'Design a service, discuss its constraints, and review the implementation as you would in a real engineering team.',
  },
  {
    id: 'ai', initial: 'A', title: 'AI practitioner', focus: 'Workflows · Evaluation',
    image: '/mentors/ai.svg', accent: 'ai',
    description: 'Learn how to turn AI experiments into useful, measurable workflows, with careful attention to quality, uncertainty, and human oversight.',
    topics: ['Applied AI workflow design', 'Model evaluation and iteration', 'Responsible integration and human feedback'],
    session: 'Prototype an AI-assisted workflow, define evaluation criteria, and use sample cases to improve its reliability.',
  },
] as const
