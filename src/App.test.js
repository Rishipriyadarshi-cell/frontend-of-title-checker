import { render, screen } from '@testing-library/react';
import App from './App';

test('renders AI title compliance heading', () => {
  render(<App />);
  const heading = screen.getByText(/AI Title Compliance Engine/i);
  expect(heading).toBeInTheDocument();
});
