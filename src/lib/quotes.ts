export const QUOTES = [
  "Start before you feel ready.",
  "You don't need motivation. You need to start.",
  "The clock is running.",
  "One task. One timer. Go.",
  "Stop thinking. Start doing.",
  "Make pressure work for you.",
  "25 minutes can change your day.",
  "Stop waiting for pressure.",
  "Your future self will thank you.",
  "Focus is a decision.",
  "Just start.",
  "Don't negotiate with the clock.",
  "Less thinking. More doing.",
];

export const quoteAt = (i: number) => QUOTES[Math.abs(i) % QUOTES.length];
