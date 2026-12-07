import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import YouTubeEmbed, { parseYouTubeEmbedUrl } from '../components/YouTubeEmbed';

function ThemeTestHarness() {
  const { theme } = useTheme();
  return <span data-testid="theme-val">{theme}</span>;
}

describe('White Daylight Theme & Embedded YouTube Course Player', () => {
  it('uses clean white daylight theme', () => {
    render(
      <ThemeProvider>
        <ThemeTestHarness />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme-val')).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('embeds Striver A2Z playlist with explicit starter video and supports No-Cookie toggle', async () => {
    const user = userEvent.setup();

    expect(
      parseYouTubeEmbedUrl('https://www.youtube.com/playlist?list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz')
    ).toBe('https://www.youtube.com/embed/EAR7De6Goz4?list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz&rel=0');

    expect(parseYouTubeEmbedUrl('https://youtu.be/Z2oxGj36vZk')).toBe(
      'https://www.youtube.com/embed/Z2oxGj36vZk?rel=0'
    );

    render(
      <YouTubeEmbed
        url="https://www.youtube.com/watch?v=EAR7De6Goz4&list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz"
        title="Striver A2Z DSA"
      />
    );

    const iframe = screen.getByTitle('Striver A2Z DSA');
    expect(iframe).toHaveAttribute(
      'src',
      'https://www.youtube.com/embed/EAR7De6Goz4?list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz&rel=0'
    );

    await user.click(screen.getByRole('button', { name: /try no-cookie player/i }));
    expect(screen.getByTitle('Striver A2Z DSA')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/EAR7De6Goz4?list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz&rel=0'
    );
  });
});
