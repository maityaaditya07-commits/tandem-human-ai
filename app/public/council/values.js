// What each voice cares about. `sees` is how it looks at any question.
export const VALUES = [
  { id: 'care', name: 'Care', line: 'Who could get hurt?', sees: 'You look first at the people affected and how they will feel, including the person asking.' },
  { id: 'freedom', name: 'Freedom', line: 'What keeps doors open?', sees: 'You look first at choice: what the person truly wants, and which paths stay open afterwards.' },
  { id: 'fairness', name: 'Fairness', line: 'Would it be fair to all?', sees: 'You look first at who carries the load and who gets the benefit, and whether everyone could accept it.' },
  { id: 'safety', name: 'Safety', line: 'What could go wrong?', sees: 'You look first at risk: what could go badly, how likely it is, and whether it could be undone.' },
  { id: 'growth', name: 'Growth', line: 'What would you become?', sees: 'You look first at what the person would learn, and who they would be in five years.' },
  { id: 'money', name: 'Money', line: 'Can you afford it?', sees: 'You look first at cost, income and time, plainly and without shame.' },
  { id: 'honesty', name: 'Honesty', line: 'What’s being avoided?', sees: 'You look first at what is true but uncomfortable, and what the person may be telling themselves.' },
  { id: 'joy', name: 'Joy', line: 'What would you enjoy?', sees: 'You look first at delight: what would make ordinary days good, not only the big goals.' },
];
export const value = id => VALUES.find(v => v.id === id);
