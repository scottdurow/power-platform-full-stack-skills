// Sample: Sidebar navigation layout
// Use as reference for multi-section pages with left nav

import React, { useState } from "react";
import { Button, Text, tokens, makeStyles } from "@fluentui/react-components";

const useStyles = makeStyles({
  container: {
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
  },
  navbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: tokens.colorBrandBackground,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    color: tokens.colorNeutralForegroundOnBrand,
    height: "60px",
    boxSizing: "border-box",
  },
  mainContent: {
    display: "flex",
    flex: 1,
    overflow: "hidden",
  },
  sidebar: {
    width: "220px",
    backgroundColor: tokens.colorNeutralBackground2,
    padding: tokens.spacingVerticalM,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  content: {
    flex: 1,
    padding: tokens.spacingHorizontalXL,
    overflow: "auto",
  },
});

const sections = ["Home", "About", "Contact"];
const subsectionsMap: Record<string, string[]> = {
  Home: ["Overview", "Recent activity", "Quick actions"],
  About: ["Our team", "Mission", "History"],
  Contact: ["Email", "Phone", "Office locations"],
};

const GeneratedComponent = () => {
  const styles = useStyles();
  const [activeSection, setActiveSection] = useState("Home");
  const [activeSubsection, setActiveSubsection] = useState("");

  const renderContent = () => {
    if (activeSubsection) {
      return <Text size={400}>Viewing: {activeSubsection}</Text>;
    }
    return <Text size={400}>Select a subsection from the sidebar.</Text>;
  };

  return (
    <div className={styles.container}>
      {/* Top nav */}
      <nav className={styles.navbar} aria-label="Main navigation">
        <Text size={600} weight="semibold" style={{ color: tokens.colorNeutralForegroundOnBrand }}>
          Application
        </Text>
        <div style={{ display: "flex", gap: tokens.spacingHorizontalL }}>
          {sections.map((sec) => (
            <Button
              key={sec}
              appearance="transparent"
              style={{ color: tokens.colorNeutralForegroundOnBrand }}
              onClick={() => { setActiveSection(sec); setActiveSubsection(""); }}
              aria-current={activeSection === sec ? "page" : undefined}
            >
              {sec}
            </Button>
          ))}
        </div>
      </nav>

      <div className={styles.mainContent}>
        {/* Sidebar */}
        <nav className={styles.sidebar} aria-label="Section navigation">
          {subsectionsMap[activeSection]?.map((sub) => (
            <Button
              key={sub}
              appearance={activeSubsection === sub ? "primary" : "subtle"}
              onClick={() => setActiveSubsection(sub)}
              style={{ justifyContent: "flex-start" }}
              aria-current={activeSubsection === sub ? "page" : undefined}
            >
              {sub}
            </Button>
          ))}
        </nav>

        {/* Content */}
        <main className={styles.content}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default GeneratedComponent;
