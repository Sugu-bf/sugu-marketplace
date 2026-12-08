// @vitest-environment jsdom
/**
 * Password reset goes by e-mail only. A phone account has no password: it
 * signs in with the code received by SMS. The phone tab used to send a paid
 * SMS and then fail every time, because the reset endpoint requires an e-mail.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, type ApiErrorCode } from "@/lib/api/errors";
import { act, fireEvent, renderWithProviders, screen } from "@/test/render";
import { ForgotPasswordPageClient } from "../components/ForgotPasswordPageClient";
import { PASSWORD_MIN_LENGTH, passwordPolicyError } from "../models/password-policy";
import { testTranslator } from "@/test/intl";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const { forgotPassword, resendOtp } = vi.hoisted(() => ({ forgotPassword: vi.fn(), resendOtp: vi.fn() }));
vi.mock("../services/auth-service", async (original) => ({
  ...(await original<typeof import("../services/auth-service")>()),
  forgotPassword,
  resendOtp,
}));

describe("ForgotPasswordPageClient", () => {
  it("asks for an e-mail only and sends phone accounts to the SMS sign-in", () => {
    renderWithProviders(<ForgotPasswordPageClient />);

    expect(screen.getByLabelText("Adresse email")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Téléphone/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Numéro de téléphone")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Se connecter par SMS" })).toHaveAttribute("href", "/login");
  });
});

/*
 * The server refuses a second e-mail within its delay. The button used to be
 * offered right after the first one, and the delay it announced was ignored.
 */
describe("ForgotPasswordPageClient — delay between two e-mails", () => {
  beforeEach(() => {
    forgotPassword.mockReset().mockResolvedValue(undefined);
    resendOtp.mockReset();
  });

  afterEach(() => vi.useRealTimers());

  async function askForACode() {
    vi.useFakeTimers();
    renderWithProviders(<ForgotPasswordPageClient />);
    const email = screen.getByLabelText("Adresse email");
    fireEvent.change(email, { target: { value: "awa@example.com" } });
    await act(async () => { fireEvent.submit(email.closest("form")!); });
    return screen.getByRole("button", { name: /Renvoyer/ });
  }

  const seconds = async (n: number) => {
    for (let i = 0; i < n; i++) await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  };

  it("starts counting with the first e-mail", async () => {
    const resend = await askForACode();

    expect(resend).toBeDisabled();
    expect(resend).toHaveTextContent("Renvoyer (60s)");
    await seconds(5);
    expect(resend).toHaveTextContent("Renvoyer (55s)");
    await seconds(55);
    expect(resend).toBeEnabled();
  });

  it("counts down the delay the server announces", async () => {
    const resend = await askForACode();
    await seconds(60);

    resendOtp.mockRejectedValue(
      new ApiError({ status: 429, code: "RATE_LIMITED" as ApiErrorCode, message: "Patientez.", details: { retryAfter: 37 } }),
    );
    await act(async () => { fireEvent.click(resend); });

    expect(screen.getByText("Patientez.")).toBeInTheDocument();
    expect(resend).toBeDisabled();
    expect(resend).toHaveTextContent("Renvoyer (37s)");
  });
});

describe("passwordPolicyError — the backend policy", () => {
  const tPolicy = testTranslator("auth.passwordPolicy");
  const shown = (password: string) => {
    const key = passwordPolicyError(password);
    return key && tPolicy(key, { min: PASSWORD_MIN_LENGTH });
  };

  it("requires eight characters, a letter and a digit", () => {
    expect(shown("abc1")).toMatch(/8 caractères/);
    expect(shown("12345678")).toMatch(/lettre/);
    expect(shown("abcdefgh")).toMatch(/chiffre/);
    expect(passwordPolicyError("motdepasse7")).toBeNull();
    expect(passwordPolicyError("Éléphant9")).toBeNull();
  });
});
