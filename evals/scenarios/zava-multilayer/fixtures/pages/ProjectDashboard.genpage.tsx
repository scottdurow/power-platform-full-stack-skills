// Project Dashboard — generative page embedded in the ZavaConstruction MDA.
// Single-file React 17 component, Fluent UI v9. Per genpage rules: NO
// <FluentProvider> wrapper (the host provides the theme) and NO 100vh (the page
// sizes to its embedding container).
import * as React from 'react';
import {
  Card,
  CardHeader,
  Text,
  Badge,
  makeStyles,
  tokens,
} from '@fluentui/react-components';

const useStyles = makeStyles({
  root: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
    gap: tokens.spacingHorizontalL,
    padding: tokens.spacingVerticalL,
  },
});

interface IssueRollup {
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  count: number;
}

export default function ProjectDashboard({ data }: { data: IssueRollup[] }) {
  const styles = useStyles();
  return (
    <div className={styles.root}>
      {data.map((r) => (
        <Card key={r.severity}>
          <CardHeader
            header={<Text weight="semibold">{r.severity}</Text>}
            action={<Badge appearance="filled">{r.count}</Badge>}
          />
        </Card>
      ))}
    </div>
  );
}
