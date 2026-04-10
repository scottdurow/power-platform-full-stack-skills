// Sample: Comprehensive form with validation, DatePicker, TimePicker
// Use as reference for form-heavy pages

import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Checkbox, Combobox, Field, Input, makeStyles, Option, Radio, RadioGroup,
  Slider, SpinButton, Switch, Textarea, tokens, Button, Text, Caption1,
  Subtitle1, Body1, MessageBar, useId as useFluentId, mergeClasses
} from "@fluentui/react-components";
import { DatePicker } from "@fluentui/react-datepicker-compat";
import { TimePicker } from "@fluentui/react-timepicker-compat";
import { CheckmarkCircle20Filled, ErrorCircle20Filled } from "@fluentui/react-icons";

const useStyles = makeStyles({
  container: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXL,
    padding: tokens.spacingHorizontalM,
    maxWidth: "800px",
    margin: "0 auto",
    width: "100%",
    boxSizing: "border-box",
    height: "100%",
    overflowY: "auto",
  },
  formSection: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalL,
    padding: tokens.spacingHorizontalL,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  sectionHeader: {
    marginBottom: tokens.spacingVerticalM,
    paddingBottom: tokens.spacingVerticalS,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  twoColumnGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: tokens.spacingHorizontalL,
  },
  buttonGroup: {
    display: "flex",
    gap: tokens.spacingHorizontalM,
    justifyContent: "flex-end",
    marginTop: tokens.spacingVerticalL,
    paddingTop: tokens.spacingVerticalM,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },
});

interface FormData {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: Date | null;
  preferredTime: string;
  contactPreference: string;
  notes: string;
  agreeToTerms: boolean;
}

interface ValidationErrors {
  [key: string]: string;
}

const GeneratedComponent: React.FC = () => {
  const styles = useStyles();
  const containerRef = useRef<HTMLDivElement>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: null,
    preferredTime: "",
    contactPreference: "",
    notes: "",
    agreeToTerms: false,
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitMessage, setSubmitMessage] = useState<{ type: "success" | "error"; content: string } | null>(null);

  const basicInfoTitleId = useFluentId("basic-info-title");
  const contactTitleId = useFluentId("contact-title");

  // Required for DatePicker and TimePicker mountNode
  useEffect(() => {
    if (containerRef.current) {
      setMountNode(containerRef.current);
    }
  }, []);

  const validateForm = useCallback((): ValidationErrors => {
    const newErrors: ValidationErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Invalid email";
    if (!formData.phone.trim()) newErrors.phone = "Phone is required";
    if (!formData.dateOfBirth) newErrors.dateOfBirth = "Date of birth is required";
    if (!formData.contactPreference) newErrors.contactPreference = "Select a preference";
    return newErrors;
  }, [formData]);

  const updateField = useCallback((field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (submitMessage) setSubmitMessage(null);
  }, [submitMessage]);

  const handleSubmit = useCallback(async () => {
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitMessage({ type: "error", content: "Please correct the errors before submitting." });
      return;
    }
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSubmitMessage({ type: "success", content: "Form submitted successfully!" });
    } catch {
      setSubmitMessage({ type: "error", content: "Failed to submit. Please try again." });
    }
  }, [validateForm]);

  useEffect(() => { setErrors(validateForm()); }, [formData, validateForm]);

  return (
    <div className={styles.container} ref={containerRef}>
      <Subtitle1 as="h1" block>User information form</Subtitle1>
      <Body1 style={{ color: tokens.colorNeutralForeground2 }} block>
        Fields marked with * are required.
      </Body1>

      {submitMessage && (
        <MessageBar intent={submitMessage.type === "success" ? "success" : "error"}>
          {submitMessage.content}
        </MessageBar>
      )}

      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} noValidate aria-label="User information form">
        {/* Basic Information */}
        <section className={styles.formSection} aria-labelledby={basicInfoTitleId}>
          <header className={styles.sectionHeader}>
            <Subtitle1 as="h2" id={basicInfoTitleId} block>Basic information</Subtitle1>
          </header>
          <div className={styles.twoColumnGrid}>
            <Field label="Full name *" validationState={errors.fullName ? "error" : "none"} validationMessage={errors.fullName}>
              <Input value={formData.fullName} onChange={(_, d) => updateField("fullName", d.value)} placeholder="Enter your name" />
            </Field>
            <Field label="Date of birth *" validationState={errors.dateOfBirth ? "error" : "none"} validationMessage={errors.dateOfBirth}>
              <DatePicker
                value={formData.dateOfBirth}
                onSelectDate={(date) => updateField("dateOfBirth", date)}
                placeholder="Select a date"
                mountNode={mountNode}
              />
            </Field>
          </div>
        </section>

        {/* Contact */}
        <section className={styles.formSection} style={{ marginTop: tokens.spacingVerticalL }} aria-labelledby={contactTitleId}>
          <header className={styles.sectionHeader}>
            <Subtitle1 as="h2" id={contactTitleId} block>Contact details</Subtitle1>
          </header>
          <div className={styles.twoColumnGrid}>
            <Field label="Email *" validationState={errors.email ? "error" : "none"} validationMessage={errors.email}>
              <Input type="email" value={formData.email} onChange={(_, d) => updateField("email", d.value)} placeholder="you@example.com" />
            </Field>
            <Field label="Phone *" validationState={errors.phone ? "error" : "none"} validationMessage={errors.phone}>
              <Input value={formData.phone} onChange={(_, d) => updateField("phone", d.value)} placeholder="+1 (555) 000-0000" />
            </Field>
          </div>
          <Field label="Contact preference *" validationState={errors.contactPreference ? "error" : "none"} validationMessage={errors.contactPreference}>
            <RadioGroup value={formData.contactPreference} onChange={(_, d) => updateField("contactPreference", d.value)} layout="horizontal">
              <Radio value="email" label="Email" />
              <Radio value="phone" label="Phone" />
              <Radio value="either" label="Either" />
            </RadioGroup>
          </Field>
          <Field label="Notes">
            <Textarea value={formData.notes} onChange={(_, d) => updateField("notes", d.value)} placeholder="Additional notes..." resize="vertical" />
          </Field>
        </section>

        <div className={styles.buttonGroup}>
          <Button appearance="secondary" onClick={() => setFormData({ fullName: "", email: "", phone: "", dateOfBirth: null, preferredTime: "", contactPreference: "", notes: "", agreeToTerms: false })}>
            Reset
          </Button>
          <Button appearance="primary" type="submit">Submit</Button>
        </div>
      </form>
    </div>
  );
};

export default GeneratedComponent;
