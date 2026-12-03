"use client";

import { FormEvent, useState } from "react";
import { ActionLink } from "@/components/action-link";
import styles from "./site.module.css";

type FormState = {
  name: string;
  phone: string;
  email: string;
  interest: string;
  message: string;
  location: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;
type SubmitStatus = "idle" | "saving" | "submitted";

const initialState: FormState = {
  name: "",
  phone: "",
  email: "",
  interest: "",
  message: "",
  location: "",
};

const validateForm = (form: FormState, needsLocation: boolean, locationError?: string): FormErrors => {
  const errors: FormErrors = {};

  if (needsLocation && !form.location) {
    errors.location = locationError || "Please pick a gym.";
  }

  if (!form.name.trim()) {
    errors.name = "Full name is required.";
  }

  if (!form.phone.trim()) {
    errors.phone = "Phone number is required.";
  }

  if (!form.email.trim()) {
    errors.email = "Email address is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }

  if (!form.interest) {
    errors.interest = "Please select an interest.";
  }

  return errors;
};

export function LeadForm({
  content,
  whatsappUrl,
  source = "website",
  onSuccess,
}: {
  content: any;
  whatsappUrl: string;
  source?: string;
  onSuccess?: () => void;
}) {
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [submitError, setSubmitError] = useState("");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const locationOptions: { value: string; label: string; note?: string }[] = content.locationOptions || [];
    const nextErrors = validateForm(form, locationOptions.length > 0, content.locationError);
    setErrors(nextErrors);
    setSubmitError("");

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setStatus("saving");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          source,
          page: window.location.href,
        }),
      });

      if (!response.ok) {
        throw new Error("Lead save failed.");
      }
    } catch {
      setStatus("idle");
      setSubmitError(content.errorText || "We couldn't save your details. Please try again or WhatsApp us directly.");
      return;
    }

    setStatus("submitted");
    onSuccess?.();
  };

  if (status === "submitted") {
    return (
      <div className={styles.formSuccess}>
        <div className={styles.successIconWrap}>
          <svg className={styles.successIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className={styles.successTitle}>{content.successTitle}</h3>
        <p className={styles.successText}>{content.successText}</p>
        <ActionLink action={content.successAction} className={`${styles.btnPrimary} ${styles.successCta}`}>
          {content.successAction.label}
        </ActionLink>
      </div>
    );
  }

  return (
    <form className={styles.leadForm} onSubmit={onSubmit} noValidate>
      <div className={styles.formGrid}>
        {content.locationOptions?.length ? (
          <fieldset className={styles.locationPicker} aria-describedby={errors.location ? `${source}-location-error` : undefined}>
            <legend className={styles.locationPickerLegend}>{content.locationLabel || "Which gym?"}</legend>
            <div className={styles.locationPickerRow}>
              {content.locationOptions.map((option: { value: string; label: string; note?: string }) => (
                <label key={option.value} className={styles.locationOption}>
                  <input
                    type="radio"
                    name={`${source}-location`}
                    value={option.value}
                    checked={form.location === option.value}
                    onChange={() => {
                      setForm((current) => ({ ...current, location: option.value }));
                      setErrors((current) => ({ ...current, location: undefined }));
                    }}
                  />
                  <span className={styles.locationOptionBox}>
                    <strong>{option.label}</strong>
                    {option.note ? <span>{option.note}</span> : null}
                  </span>
                </label>
              ))}
            </div>
            {errors.location ? (
              <p id={`${source}-location-error`} className={styles.formError}>
                {errors.location}
              </p>
            ) : null}
          </fieldset>
        ) : null}
        <Field
          id="name"
          label={content.nameLabel}
          type="text"
          value={form.name}
          autoComplete="name"
          error={errors.name}
          onChange={(value) => {
            setForm((current) => ({ ...current, name: value }));
            setErrors((current) => ({ ...current, name: undefined }));
          }}
        />
        <Field
          id="phone"
          label={content.phoneLabel}
          type="tel"
          value={form.phone}
          autoComplete="tel"
          error={errors.phone}
          onChange={(value) => {
            setForm((current) => ({ ...current, phone: value }));
            setErrors((current) => ({ ...current, phone: undefined }));
          }}
        />

        <Field
          id="email"
          label={content.emailLabel || "Email Address (required)"}
          type="email"
          value={form.email}
          autoComplete="email"
          error={errors.email}
          onChange={(value) => {
            setForm((current) => ({ ...current, email: value }));
            setErrors((current) => ({ ...current, email: undefined }));
          }}
        />

        <div className={`${styles.formGroup} ${styles.selectGroup}`}>
          <label htmlFor="interest" className={styles.selectLabel}>
            {content.interestLabel}
          </label>
          <select
            id="interest"
            name="interest"
            className={`${styles.formSelect} ${errors.interest ? styles.formControlInvalid : ""}`}
            required
            aria-invalid={errors.interest ? "true" : undefined}
            aria-describedby={errors.interest ? "interest-error" : undefined}
            value={form.interest}
            onChange={(event) => {
              setForm((current) => ({ ...current, interest: event.target.value }));
              setErrors((current) => ({ ...current, interest: undefined }));
            }}
          >
            <option value="" disabled>
              {content.interestPlaceholder}
            </option>
            {content.options.map((option: { value: string; label: string }) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className={styles.selectIcon}>
            <svg className={styles.chevronIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
          {errors.interest ? (
            <p id="interest-error" className={styles.formError}>
              {errors.interest}
            </p>
          ) : null}
        </div>

        <Field
          id="message"
          label={content.messageLabel}
          type="text"
          value={form.message}
          autoComplete="off"
          required={false}
          onChange={(value) => setForm((current) => ({ ...current, message: value }))}
        />

        <div>
          <button type="submit" className={`${styles.btnPrimary} ${styles.formSubmit}`} disabled={status === "saving"}>
            {status === "saving" ? content.savingLabel || "Saving..." : content.submitLabel}
          </button>
          {submitError ? <p className={styles.formSubmitError}>{submitError}</p> : null}
          <p className={styles.formNote}>{content.note}</p>
        </div>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  type,
  value,
  autoComplete,
  required = true,
  error,
  onChange,
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  autoComplete: string;
  required?: boolean;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={styles.formGroup}>
      <input
        id={id}
        name={id}
        type={type}
        className={`${styles.formInput} ${error ? styles.formControlInvalid : ""}`}
        placeholder={label}
        required={required}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <label htmlFor={id} className={styles.formLabel}>
        {label}
      </label>
      {error ? (
        <p id={`${id}-error`} className={styles.formError}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
