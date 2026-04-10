// Sample: Multi-step wizard flow with validation
// Use as reference for wizard/stepper pages

import React, { useState } from "react";
import {
  Button, Text, RadioGroup, Radio, Divider, ProgressBar, tokens
} from "@fluentui/react-components";

interface WizardResponses {
  question1: string;
  question2: string;
  question3: string;
  question4: string;
}

const Step1 = ({ responses, setResponses }: { responses: WizardResponses; setResponses: React.Dispatch<React.SetStateAction<WizardResponses>> }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
    <Text id="q1-label" size={300} block>Have all required documents been submitted?</Text>
    <RadioGroup
      aria-labelledby="q1-label"
      value={responses.question1}
      onChange={(_, data) => setResponses(prev => ({ ...prev, question1: data.value }))}
    >
      <Radio value="yes" label="Yes" />
      <Radio value="no" label="No" />
    </RadioGroup>
    <Divider />
    <Text id="q2-label" size={300} block>Has the applicant been verified?</Text>
    <RadioGroup
      aria-labelledby="q2-label"
      value={responses.question2}
      onChange={(_, data) => setResponses(prev => ({ ...prev, question2: data.value }))}
    >
      <Radio value="yes" label="Yes" />
      <Radio value="no" label="No" />
    </RadioGroup>
  </div>
);

const Step2 = ({ responses, setResponses }: { responses: WizardResponses; setResponses: React.Dispatch<React.SetStateAction<WizardResponses>> }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
    <Text id="q3-label" size={300} block>Is the request within the allowed timeframe?</Text>
    <RadioGroup
      aria-labelledby="q3-label"
      value={responses.question3}
      onChange={(_, data) => setResponses(prev => ({ ...prev, question3: data.value }))}
    >
      <Radio value="yes" label="Yes" />
      <Radio value="no" label="No" />
    </RadioGroup>
    <Divider />
    <Text id="q4-label" size={300} block>Does this comply with regulatory requirements?</Text>
    <RadioGroup
      aria-labelledby="q4-label"
      value={responses.question4}
      onChange={(_, data) => setResponses(prev => ({ ...prev, question4: data.value }))}
    >
      <Radio value="yes" label="Yes" />
      <Radio value="no" label="No" />
    </RadioGroup>
  </div>
);

const ConfirmationStep = ({ responses }: { responses: WizardResponses }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
    <Text size={400} weight="semibold" block>Review your answers</Text>
    <Text size={300} block>Documents submitted: {responses.question1 || "Not answered"}</Text>
    <Text size={300} block>Applicant verified: {responses.question2 || "Not answered"}</Text>
    <Text size={300} block>Within timeframe: {responses.question3 || "Not answered"}</Text>
    <Text size={300} block>Regulatory compliance: {responses.question4 || "Not answered"}</Text>
  </div>
);

const GeneratedComponent = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [responses, setResponses] = useState<WizardResponses>({
    question1: "",
    question2: "",
    question3: "",
    question4: "",
  });

  const steps = [
    { content: <Step1 responses={responses} setResponses={setResponses} /> },
    { content: <Step2 responses={responses} setResponses={setResponses} /> },
    { content: <ConfirmationStep responses={responses} /> },
  ];

  const totalSteps = steps.length;
  const progress = (currentStep + 1) / totalSteps;

  const validateStep = (): boolean => {
    const validationMap: Record<number, boolean> = {
      0: Boolean(responses.question1 && responses.question2),
      1: Boolean(responses.question3 && responses.question4),
    };
    return currentStep === totalSteps - 1 || validationMap[currentStep];
  };

  return (
    <div style={{ width: "100%", height: "100%", padding: "0.5rem", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <ProgressBar
        value={progress}
        thickness="large"
        shape="rounded"
        style={{ marginBottom: "0.75rem", width: "100%", maxWidth: "800px" }}
        aria-valuenow={progress * 100}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Wizard progress"
      />
      <section
        style={{
          marginTop: "0.75rem",
          padding: "0.75rem",
          borderRadius: tokens.borderRadiusSmall,
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
          width: "100%",
          maxWidth: "800px",
          backgroundColor: "#fff",
        }}
        role="region"
        aria-labelledby={`step-title-${currentStep}`}
      >
        {steps[currentStep].content}
      </section>
      <div style={{ marginTop: "0.75rem", display: "flex", justifyContent: "space-between", width: "100%", maxWidth: "800px" }}>
        <Button
          appearance="secondary"
          disabled={currentStep === 0}
          onClick={() => setCurrentStep(prev => prev - 1)}
          aria-label="Go to previous step"
        >
          Back
        </Button>
        {currentStep < steps.length - 1 ? (
          <Button
            appearance="primary"
            disabled={!validateStep()}
            onClick={() => setCurrentStep(prev => prev + 1)}
            aria-label="Go to next step"
          >
            Next
          </Button>
        ) : null}
      </div>
    </div>
  );
};

export default GeneratedComponent;
