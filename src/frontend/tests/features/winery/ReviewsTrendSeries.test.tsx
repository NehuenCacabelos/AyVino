import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import type { BarChartProps } from '@mui/x-charts/BarChart';
import { ayvinoTheme } from '@/theme/ayvinoTheme';

const capturedBarChartProps: BarChartProps[] = [];

vi.mock('@mui/x-charts/BarChart', () => ({
  BarChart: (props: BarChartProps) => {
    capturedBarChartProps.push(props);
    return <div data-testid="mock-bar-chart" />;
  },
}));

import ReviewsTrendCard from '@/features/winery/components/ratings/ReviewsTrendCard';

describe('ReviewsTrendCard - series semanal anterior y actual', () => {
  beforeEach(() => {
    capturedBarChartProps.length = 0;
  });

  it('arma dos series apiladas: semanas anteriores al 35% y semana actual en gold pleno', () => {
    render(
      <ThemeProvider theme={ayvinoTheme}>
        <ReviewsTrendCard
          reviewsLast30Days={9}
          reviewsByWeek={[
            { weekStart: '2026-11-23', count: 2 },
            { weekStart: '2026-11-30', count: 4 },
            { weekStart: '2026-12-07', count: 3 },
          ]}
        />
      </ThemeProvider>,
    );

    expect(capturedBarChartProps).toHaveLength(1);
    const props = capturedBarChartProps[0];

    expect(props.series).toHaveLength(2);
    expect(props.series[0]).toMatchObject({
      id: 'previous-weeks',
      label: 'Semanas anteriores',
      stack: 'weekly',
      color: 'rgba(180, 140, 54, 0.35)',
      data: [2, 4, 0],
    });
    expect(props.series[1]).toMatchObject({
      id: 'current-week',
      label: 'Esta semana',
      stack: 'weekly',
      color: '#b48c36',
      data: [0, 0, 3],
    });
  });
});
