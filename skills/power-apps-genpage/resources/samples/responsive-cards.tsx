// Sample: Responsive card layout with Fluent UI v9
// Use as reference for card-based gallery pages

import React from "react";
import {
  makeStyles, tokens, Button, Text, Caption1, Subtitle1, Body1,
  mergeClasses, Card, CardHeader, useId
} from "@fluentui/react-components";
import { MoreHorizontalRegular } from "@fluentui/react-icons";

const useStyles = makeStyles({
  container: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXXL,
    padding: tokens.spacingHorizontalM,
    width: "100%",
    boxSizing: "border-box",
  },
  cardsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: tokens.spacingVerticalL,
    width: "100%",
  },
  card: {
    width: "100%",
    maxWidth: "480px",
    height: "fit-content",
    cursor: "pointer",
    transition: "transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out",
    "&:hover": {
      transform: "translateY(-2px)",
      boxShadow: tokens.shadow8,
    },
    "&:focus-visible": {
      outline: `2px solid ${tokens.colorBrandBackground}`,
      outlineOffset: "2px",
    },
  },
  sectionHeader: { marginBottom: tokens.spacingVerticalM },
  cardContent: {
    padding: tokens.spacingHorizontalM,
    lineHeight: tokens.lineHeightBase300,
  },
  logo: {
    borderRadius: tokens.borderRadiusSmall,
    width: "48px",
    height: "48px",
    backgroundColor: tokens.colorNeutralBackground3,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "24px",
  },
});

interface CardItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  emoji: string;
}

const sampleCards: CardItem[] = [
  { id: "1", title: "Sales dashboard", subtitle: "Sales Team", description: "Track quarterly revenue, pipeline metrics, and team performance.", emoji: "📊" },
  { id: "2", title: "Customer portal", subtitle: "Support Team", description: "Self-service portal for customer inquiries and case management.", emoji: "🎧" },
  { id: "3", title: "Inventory tracker", subtitle: "Operations", description: "Real-time inventory levels, reorder alerts, and warehouse management.", emoji: "📦" },
  { id: "4", title: "HR onboarding", subtitle: "Human Resources", description: "Streamlined onboarding workflow for new employees.", emoji: "👋" },
];

const ResponsiveCard: React.FC<{ item: CardItem }> = ({ item }) => {
  const styles = useStyles();
  const cardId = useId("card");

  const handleClick = React.useCallback(() => {
    console.log(`Card clicked: ${item.id}`);
  }, [item.id]);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleClick();
      }
    },
    [handleClick]
  );

  return (
    <Card
      className={styles.card}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Open ${item.title}`}
      id={cardId}
    >
      <CardHeader
        image={<div className={styles.logo} role="img" aria-label={`${item.title} icon`}>{item.emoji}</div>}
        header={<Text weight="semibold" block>{item.title}</Text>}
        description={<Caption1 block>{item.subtitle}</Caption1>}
        action={
          <Button
            appearance="transparent"
            icon={<MoreHorizontalRegular />}
            aria-label={`More options for ${item.title}`}
            onClick={(e) => { e.stopPropagation(); }}
          />
        }
      />
      <div className={styles.cardContent}>
        <Text block>{item.description}</Text>
      </div>
    </Card>
  );
};

const GeneratedComponent: React.FC = () => {
  const styles = useStyles();

  return (
    <div className={styles.container}>
      <header className={styles.sectionHeader}>
        <Subtitle1 as="h1" block>Applications</Subtitle1>
        <Body1 style={{ color: tokens.colorNeutralForeground2 }} block>
          Browse available applications
        </Body1>
      </header>
      <div className={styles.cardsGrid}>
        {sampleCards.map((item) => (
          <ResponsiveCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
};

export default GeneratedComponent;
