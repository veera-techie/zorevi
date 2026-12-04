
"use strict";

const API = {
    customers: "/api/customers",
    emailSend: "/api/email-otp/send",
    emailVerify: "/api/email-otp/verify",
    smsSend: "/api/sms-otp/send",
    smsVerify: "/api/sms-otp/verify",
    access: "/api/payment-access",
    payments: "/api/payments",
    demo: "/api/demo/payments",
    receipts: "/api/receipts"
};

const bookingCheckout = (() => {
    const params = new URLSearchParams(window.location.search);
    const amount = Number(params.get("amount"));
    const returnOrigin = params.get("returnOrigin") || "";
    const paymentAttemptId = params.get("paymentAttemptId") || "";
    if (
        params.get("flow") !== "booking" ||
        !params.get("bookingReference") ||
        !/^[0-9a-f-]{36}$/i.test(paymentAttemptId) ||
        !Number.isFinite(amount) || amount <= 0 ||
        !["http://localhost:5173", "http://127.0.0.1:5173"].includes(returnOrigin)
    ) return null;
    return {
        bookingReference: params.get("bookingReference"),
        paymentAttemptId,
        amount,
        returnOrigin,
        title: new Intl.NumberFormat("en-IN", {
            style: "currency", currency: "INR",
            minimumFractionDigits: 0, maximumFractionDigits: 2
        }).format(amount)
    };
})();

const $ = id => document.getElementById(id);

let currentCustomer = null;
let emailVerified = false;
let smsVerified = false;
let paymentAllowed = false;
let selectedMethod = "";
let activePaymentId = null;
let activePaymentMethod = "";
let paymentHistory = [];
let bankAuthorizationConfirmed = false;
let activeWizardStep = 1;

/* --------------------------------------------------
   Common helpers
-------------------------------------------------- */

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(options.headers || {})
        }
    });

    const raw = await response.text();
    let data = {};

    if (raw) {
        try {
            data = JSON.parse(raw);
        } catch {
            data = { message: raw };
        }
    }

    if (!response.ok) {
        throw new Error(
            data.message || data.error || `Request failed (${response.status})`
        );
    }

    return data;
}

function showMessage(id, message, type = "info") {
    const element = $(id);
    if (!element) return;

    element.textContent = message;
    element.className = `message ${type}`;
}

function clearMessage(id) {
    showMessage(id, "");
}

function money(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(Number(value) || 0);
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function paymentIdOf(payment) {
    return payment?.paymentId ??
        payment?.id ??
        payment?.payment?.paymentId ??
        payment?.payment?.id ??
        null;
}

function statusOf(payment) {
    return String(
        payment?.paymentStatus ??
        payment?.status ??
        "PENDING"
    ).toUpperCase();
}

function normalizeMethod(value) {
    return String(value || "")
        .trim()
        .toUpperCase()
        .replace(/[\s/-]+/g, "_")
        .replace(/_+/g, "_");
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? String(value)
        : date.toLocaleString();
}

function setButtonBusy(button, busy, busyText = "Please wait...") {
    if (!button) return;

    if (busy) {
        if (!button.dataset.originalText) {
            button.dataset.originalText = button.textContent;
        }

        button.textContent = busyText;
        button.disabled = true;
    } else {
        button.textContent =
            button.dataset.originalText || button.textContent;

        delete button.dataset.originalText;
        button.disabled = false;
    }
}

/* --------------------------------------------------
   Modal and three-step wizard
-------------------------------------------------- */


function showWizardStep(step) {
    activeWizardStep = Math.max(1, Math.min(4, step));

    document.querySelectorAll("[data-wizard-step]").forEach(section => {
        section.classList.toggle(
            "active",
            Number(section.dataset.wizardStep) === activeWizardStep
        );
    });

    document.querySelectorAll("[data-progress-step]").forEach(indicator => {
        const number = Number(indicator.dataset.progressStep);

        indicator.classList.toggle("active", number === activeWizardStep);
        indicator.classList.toggle("complete", number < activeWizardStep);
    });

    const isReceiptStep = activeWizardStep === 4;

    $("wizardBackButton").classList.toggle(
        "hidden",
        activeWizardStep === 1 || isReceiptStep
    );

    $("wizardNextButton").classList.toggle(
        "hidden",
        activeWizardStep === 3 || isReceiptStep
    );

    $("wizardFooterMessage").textContent =
        activeWizardStep === 1
            ? "Step 1: register the customer to continue."
            : activeWizardStep === 2
                ? "Step 2: verify email and SMS OTPs."
                : activeWizardStep === 3
                    ? "Step 3: complete your demo checkout."
                    : "Step 4: your payment receipt is ready.";

    document.querySelector(".wizard-footer").classList.toggle(
        "hidden",
        isReceiptStep
    );

    $("paymentModalTitle").textContent = isReceiptStep
        ? "Payment Receipt"
        : bookingCheckout
            ? `Pay ${bookingCheckout.title} Advance`
            : "Add Payment";
}

function openPaymentWizard() {
    $("paymentModal").classList.remove("hidden");
    $("paymentModal").setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    showWizardStep(1);
}

function closePaymentWizard() {
    $("paymentModal").classList.add("hidden");
    $("paymentModal").setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
}

$("openPaymentModal").addEventListener("click", openPaymentWizard);
$("closePaymentModal").addEventListener("click", closePaymentWizard);

$("paymentModal").addEventListener("click", event => {
    if (event.target.dataset.closeModal === "true") {
        closePaymentWizard();
    }
});

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        !$("paymentModal").classList.contains("hidden")
    ) {
        closePaymentWizard();
    }
});

$("wizardBackButton").addEventListener("click", () => {
    showWizardStep(activeWizardStep - 1);
});

$("wizardNextButton").addEventListener("click", async () => {
    if (activeWizardStep === 1) {
        if (!currentCustomer?.id) {
            showMessage(
                "customerMessage",
                "Register the customer successfully before continuing.",
                "error"
            );
            return;
        }

        showWizardStep(2);
        return;
    }

    if (activeWizardStep === 2) {
        await refreshPaymentAccess();

        if (!emailVerified || !smsVerified || !paymentAllowed) {
            $("verificationStatus").textContent =
                "Verify both email and SMS OTPs and confirm payment access.";
            $("verificationStatus").className =
                "notice notice-error";
            return;
        }

        showWizardStep(3);
    }
});

/* --------------------------------------------------
   Customer registration
-------------------------------------------------- */

function resetVerification() {
    emailVerified = false;
    smsVerified = false;
    paymentAllowed = false;

    $("emailOtp").value = "";
    $("smsOtp").value = "";

    $("sendEmailOtpButton").disabled = !currentCustomer;
    $("verifyEmailOtpButton").disabled = true;
    $("sendSmsOtpButton").disabled = !currentCustomer;
    $("verifySmsOtpButton").disabled = true;

    showMessage("emailOtpMessage", "");
    showMessage("smsOtpMessage", "");

    $("verificationStatus").textContent = currentCustomer
        ? "Verify both email and mobile OTP to enable checkout."
        : "Register a customer before starting verification.";

    $("verificationStatus").className = "notice";
    updateCreateButton();
}

function renderCustomer(customer) {
    if (!customer || customer.id == null) {
        throw new Error(
            "The API response did not contain a customer ID. Check the customer registration response."
        );
    }

    currentCustomer = customer;

    $("customerSummary").classList.remove("hidden");
    $("customerSummary").innerHTML = `
        <strong>Customer registered successfully</strong>
        <div class="summary-grid">
            <span>Name</span>
            <strong>${escapeHtml(customer.fullName ?? customer.name ?? "")}</strong>
            <span>Customer ID</span>
            <strong>${escapeHtml(customer.id)}</strong>
            <span>Email</span>
            <strong>${escapeHtml(customer.email ?? "")}</strong>
            <span>Mobile</span>
            <strong>${escapeHtml(customer.mobileNumber ?? "")}</strong>
            <span>Payment amount</span>
            <strong>${money(customer.paymentAmount)}</strong>
        </div>`;

    $("checkoutCustomer").textContent =
        customer.fullName ?? customer.name ?? `Customer #${customer.id}`;

    $("checkoutAmount").textContent = money(customer.paymentAmount);

    resetVerification();
}

$("customerForm").addEventListener("submit", async event => {
    event.preventDefault();

    const button = $("registerButton");
    setButtonBusy(button, true, "Registering...");
    clearMessage("customerMessage");

    const body = {
        fullName: $("fullName").value.trim(),
        email: $("email").value.trim(),
        mobileNumber: $("mobileNumber").value.trim(),
        paymentAmount: Number($("paymentAmount").value)
    };

    if (
        !body.fullName ||
        !body.email ||
        !/^\d{10}$/.test(body.mobileNumber) ||
        !Number.isFinite(body.paymentAmount) ||
        body.paymentAmount <= 0
    ) {
        showMessage(
            "customerMessage",
            "Enter a name, valid email, 10-digit mobile number, and positive payment amount.",
            "error"
        );

        setButtonBusy(button, false);
        return;
    }

    try {
        const customer = await apiRequest(API.customers, {
            method: "POST",
            body: JSON.stringify(body)
        });

        renderCustomer(customer);
        hideReceipt();
        hidePaymentResult();

        showMessage(
            "customerMessage",
            "Customer registered successfully.",
            "success"
        );

        if (bookingCheckout) showWizardStep(2);
        await loadPayments();
    } catch (error) {
        showMessage("customerMessage", error.message, "error");
    } finally {
        setButtonBusy(button, false);
    }
});

/* --------------------------------------------------
   Email and SMS OTP
-------------------------------------------------- */


async function sendOtp(kind) {
    if (!currentCustomer?.id) {
        showMessage(
            `${kind}OtpMessage`,
            "Register a customer first.",
            "error"
        );
        return;
    }

    const button = kind === "email"
        ? $("sendEmailOtpButton")
        : $("sendSmsOtpButton");

    setButtonBusy(button, true, "Sending...");

    try {
        const result = await apiRequest(
            `${API[kind + "Send"]}/${encodeURIComponent(currentCustomer.id)}`,
            { method: "POST" }
        );

        console.log(`${kind.toUpperCase()} OTP API response:`, result);

        let message = result.message ||
            `${kind.toUpperCase()} OTP request completed.`;

        // Display an OTP only if the backend explicitly returns
        // a demo OTP for development/testing.
        if (kind === "email" && result.demoOtp != null) {
            message += ` Demo OTP: ${result.demoOtp}`;
        }

        showMessage(
            `${kind}OtpMessage`,
            message,
            "success"
        );

        $(`${kind}Otp`).value = "";

        $(
            kind === "email"
                ? "verifyEmailOtpButton"
                : "verifySmsOtpButton"
        ).disabled = false;

    } catch (error) {
        console.error(`${kind.toUpperCase()} OTP error:`, error);

        showMessage(
            `${kind}OtpMessage`,
            error.message,
            "error"
        );
    } finally {
        setButtonBusy(button, false);
    }
}


$("sendEmailOtpButton").addEventListener(
    "click",
    () => sendOtp("email")
);

$("sendSmsOtpButton").addEventListener(
    "click",
    () => sendOtp("sms")
);

async function verifyOtp(kind) {
    if (!currentCustomer?.id) {
        showMessage(
            `${kind}OtpMessage`,
            "Register a customer first.",
            "error"
        );
        return;
    }

    const otp = $(`${kind}Otp`).value.trim();

    if (!otp) {
        showMessage(
            `${kind}OtpMessage`,
            "Enter the OTP first.",
            "error"
        );
        return;
    }

    const button = kind === "email"
        ? $("verifyEmailOtpButton")
        : $("verifySmsOtpButton");

    setButtonBusy(button, true, "Verifying...");

    try {
        const result = await apiRequest(
            `${API[kind + "Verify"]}/${encodeURIComponent(currentCustomer.id)}`,
            {
                method: "POST",
                body: JSON.stringify({ otp })
            }
        );

        const verified =
            result.verified === true ||
            result.success === true ||
            result.valid === true ||
            /verif|success/i.test(result.message || "");

        if (!verified) {
            throw new Error(
                result.message ||
                "The backend did not confirm OTP verification."
            );
        }

        if (kind === "email") {
            emailVerified = true;
        } else {
            smsVerified = true;
        }

        showMessage(
            `${kind}OtpMessage`,
            result.message || `${kind.toUpperCase()} OTP verified.`,
            "success"
        );

        await refreshPaymentAccess();
    } catch (error) {
        if (kind === "email") {
            emailVerified = false;
        } else {
            smsVerified = false;
        }

        showMessage(`${kind}OtpMessage`, error.message, "error");
        await refreshPaymentAccess();
    } finally {
        setButtonBusy(button, false);
    }
}

$("verifyEmailOtpButton").addEventListener(
    "click",
    () => verifyOtp("email")
);

$("verifySmsOtpButton").addEventListener(
    "click",
    () => verifyOtp("sms")
);

async function refreshPaymentAccess() {
    paymentAllowed = false;

    if (!currentCustomer?.id) {
        updateCreateButton();
        return;
    }

    try {
        const result = await apiRequest(
            `${API.access}/${encodeURIComponent(currentCustomer.id)}`
        );

        paymentAllowed = result.paymentAllowed === true;

        $("verificationStatus").textContent = paymentAllowed
            ? "Payment access enabled. Both verifications are complete."
            : result.message ||
                "Both email and SMS verification are required.";

        $("verificationStatus").className = paymentAllowed
            ? "notice notice-success"
            : "notice";

    } catch (error) {
        $("verificationStatus").textContent =
            `Unable to check payment access: ${error.message}`;

        $("verificationStatus").className = "notice notice-error";
    }

    updateCreateButton();
}

/* --------------------------------------------------
   Payment method fields
-------------------------------------------------- */

const methodInfo = {
    UPI: {
        title: "UPI Payment",
        description: "Enter a sample UPI ID or payment reference."
    },
    QR_CODE: {
        title: "QR Code Payment",
        description: "Enter a demo QR payment reference."
    },
    NET_BANKING: {
        title: "Net Banking",
        description: "Choose a bank for simulated authorization."
    },
    DEBIT_CARD: {
        title: "Debit Card",
        description: "Demo only. Never enter real card details."
    },
    CREDIT_CARD: {
        title: "Credit Card",
        description: "Demo only. Never enter real card details."
    },
    CASH: {
        title: "Cash Payment",
        description: "Record the cashier and the amount received."
    },
    CHEQUE_DD: {
        title: "Cheque / Demand Draft",
        description: "Record the instrument details for simulated clearance."
    }
};

function field(
    id,
    label,
    type = "text",
    placeholder = "",
    required = true,
    extra = ""
) {
    return `
        <div class="field">
            <label for="${id}">${escapeHtml(label)}${required ? " *" : ""}</label>
            <input
                id="${id}"
                name="${id}"
                type="${type}"
                placeholder="${escapeHtml(placeholder)}"
                ${required ? "required" : ""}
                ${extra}>
        </div>`;
}

function selectField(id, label, options, required = true) {
    return `
        <div class="field">
            <label for="${id}">${escapeHtml(label)}${required ? " *" : ""}</label>
            <select id="${id}" name="${id}" ${required ? "required" : ""}>
                <option value="">Choose ${escapeHtml(label.toLowerCase())}</option>
                ${options.map(item => `
                    <option value="${escapeHtml(item.value)}">
                        ${escapeHtml(item.label)}
                    </option>
                `).join("")}
            </select>
        </div>`;
}

function methodTemplate(method) {
    switch (method) {
        case "UPI":
            return `
                ${field("payerName", "Payer name")}
                ${field("paymentReference", "UPI ID / reference", "text", "example@upi")}
                <p class="field-help full-width">
                    Demo only. No real UPI transaction is initiated.
                </p>`;

        case "QR_CODE":
            return `
                ${field("payerName", "Payer name")}
                ${field("paymentReference", "QR payment reference", "text", "DEMO-QR-001")}
                <p class="field-help full-width">
                    This is a simulated QR payment, not a payable QR code.
                </p>`;

        case "NET_BANKING":
            return `
                ${field("payerName", "Account holder name")}
                ${selectField("bankName", "Bank name", [
                    { value: "State Bank of India", label: "State Bank of India" },
                    { value: "HDFC Bank", label: "HDFC Bank" },
                    { value: "ICICI Bank", label: "ICICI Bank" },
                    { value: "Axis Bank", label: "Axis Bank" },
                    { value: "Kotak Mahindra Bank", label: "Kotak Mahindra Bank" },
                    { value: "Punjab National Bank", label: "Punjab National Bank" },
                    { value: "Other Bank", label: "Other Bank" }
                ])}
                <div class="full-width">
                    <button type="button" id="continueBankButton"
                            class="btn btn-secondary">
                        Continue to bank (demo)
                    </button>
                </div>`;

        case "DEBIT_CARD":
        case "CREDIT_CARD":
            return `
                ${field("payerName", "Payer name")}
                <p class="field-help full-width">
                    Card numbers, expiry dates, CVVs and PINs are not required
                    or sent to the backend for this simulation.
                </p>`;

        case "CASH":
            return `
                ${field("payerName", "Payer name")}
                ${field("receivedBy", "Received by")}
                ${field("amountReceived", "Amount received (₹)", "number", "", true,
                    'min="0.01" step="0.01"')}`;

        case "CHEQUE_DD":
            return `
                ${field("payerName", "Remitter / payer name")}
                ${selectField("instrumentType", "Instrument type", [
                    { value: "CHEQUE", label: "Cheque" },
                    { value: "DD", label: "Demand Draft (DD)" }
                ])}
                ${field("instrumentNumber", "Cheque / DD number")}
                ${field("bankName", "Bank name")}
                ${field("instrumentDate", "Instrument date", "date")}`;

        default:
            return "";
    }
}

function selectMethod(method) {
    selectedMethod = normalizeMethod(method);
    bankAuthorizationConfirmed = false;

    document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
        input.checked = input.value === selectedMethod;
    });

    $("methodFormPanel").classList.remove("hidden");
    $("methodFormTitle").textContent =
        methodInfo[selectedMethod]?.title || "Payment details";
    $("methodDescription").textContent =
        methodInfo[selectedMethod]?.description || "";

    $("methodFields").innerHTML = methodTemplate(selectedMethod);
    $("bankAuthorization").classList.add("hidden");
    $("bankAuthorization").innerHTML = "";

    $("methodForm").reset();

    clearMessage("paymentMessage");
    updateCreateButton();

    if (selectedMethod === "NET_BANKING") {
        $("continueBankButton").addEventListener(
            "click",
            showBankAuthorization
        );
    }

    $("methodFormPanel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
    input.addEventListener("change", () => selectMethod(input.value));
});

$("changeMethodButton").addEventListener("click", () => {
    $("methodFormPanel").classList.add("hidden");
    selectedMethod = "";
    bankAuthorizationConfirmed = false;

    document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
        input.checked = false;
    });

    updateCreateButton();
});

function showBankAuthorization() {
    const bank = $("bankName").value;
    const payer = $("payerName").value.trim();

    if (!bank || !payer) {
        showMessage(
            "paymentMessage",
            "Enter the account holder name and select a bank first.",
            "error"
        );
        return;
    }

    $("bankAuthorization").classList.remove("hidden");
    $("bankAuthorization").innerHTML = `
        <div class="bank-page">
            <h3>${escapeHtml(bank)} — Demo Authorization</h3>
            <p>Account holder: ${escapeHtml(payer)}</p>
            <p>
                This is a local simulation. No real bank connection,
                banking password, PIN or OTP is used.
            </p>
            <button type="button" id="authorizeBankDemoButton"
                    class="btn btn-primary">
                Confirm demo authorization
            </button>
            <p id="bankAuthorizationMessage" class="message" role="status"></p>
        </div>`;

    $("authorizeBankDemoButton").addEventListener("click", () => {
        bankAuthorizationConfirmed = true;

        showMessage(
            "bankAuthorizationMessage",
            "Demo authorization confirmed.",
            "success"
        );

        updateCreateButton();
    });
}

function getMethodRequest() {
    const get = id => $(id)?.value?.trim() ?? "";
    const body = {};

    switch (selectedMethod) {
        case "UPI":
        case "QR_CODE":
            body.payerName = get("payerName");
            body.paymentReference = get("paymentReference");
            break;

        case "NET_BANKING":
            body.payerName = get("payerName");
            body.bankName = get("bankName");
            break;

        case "DEBIT_CARD":
        case "CREDIT_CARD":
            body.payerName = get("payerName");
            break;

        case "CASH":
            body.payerName = get("payerName");
            body.receivedBy = get("receivedBy");
            body.amountReceived = get("amountReceived");
            break;

        case "CHEQUE_DD":
            body.payerName = get("payerName");
            body.remitterName = get("payerName");
            body.instrumentType = get("instrumentType");
            body.instrumentNumber = get("instrumentNumber");
            body.bankName = get("bankName");
            body.instrumentDate = get("instrumentDate");
            break;
    }

    return body;
}

function validateMethodForm() {
    if (!selectedMethod) return "Select a payment method.";

    const requiredIds = {
        UPI: ["payerName", "paymentReference"],
        QR_CODE: ["payerName", "paymentReference"],
        NET_BANKING: ["payerName", "bankName"],
        DEBIT_CARD: ["payerName"],
        CREDIT_CARD: ["payerName"],
        CASH: ["payerName", "receivedBy", "amountReceived"],
        CHEQUE_DD: [
            "payerName", "instrumentType", "instrumentNumber",
            "bankName", "instrumentDate"
        ]
    }[selectedMethod] || [];

    for (const id of requiredIds) {
        const input = $(id);

        if (!input || !input.value.trim()) {
            input?.focus();
            return "Please complete all required fields.";
        }
    }

    if (selectedMethod === "CASH") {
        const received = Number($("amountReceived").value);
        const due = Number(currentCustomer?.paymentAmount);

        if (!Number.isFinite(received) || received <= 0) {
            return "Amount received must be greater than zero.";
        }

        if (Math.abs(received - due) > 0.009) {
            return `Amount received must equal ${money(due)}.`;
        }
    }

    if (
        selectedMethod === "NET_BANKING" &&
        !bankAuthorizationConfirmed
    ) {
        return "Confirm the demo bank authorization before continuing.";
    }

    return "";
}

function updateCreateButton() {
    $("createPaymentButton").disabled = !(
        currentCustomer?.id &&
        paymentAllowed &&
        emailVerified &&
        smsVerified &&
        selectedMethod
    );
}

/* --------------------------------------------------
   Create payment
-------------------------------------------------- */

$("methodForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentCustomer?.id) {
        showMessage("paymentMessage", "Register a customer first.", "error");
        return;
    }

    await refreshPaymentAccess();

    if (!paymentAllowed || !emailVerified || !smsVerified) {
        showMessage(
            "paymentMessage",
            "Verify both email and SMS OTP before creating a payment.",
            "error"
        );
        return;
    }

    const validationError = validateMethodForm();

    if (validationError) {
        showMessage("paymentMessage", validationError, "error");
        return;
    }

    const button = $("createPaymentButton");
    setButtonBusy(button, true, "Creating payment...");

    const body = {
        customerId: String(currentCustomer.id),
        paymentMethod: selectedMethod,
        ...(bookingCheckout
            ? { bookingReference: bookingCheckout.bookingReference }
            : {}),
        ...getMethodRequest()
    };

    try {
        const result = await apiRequest(API.payments, {
            method: "POST",
            body: JSON.stringify(body)
        });

        activePaymentId = paymentIdOf(result);
        activePaymentMethod = normalizeMethod(
            result.paymentMethod || selectedMethod
        );

        if (!activePaymentId) {
            throw new Error("The backend did not return a payment ID.");
        }

        showMessage(
            "paymentMessage",
            result.message || "Payment record created.",
            "success"
        );

        showPaymentResult({
            ...result,
            paymentId: activePaymentId,
            paymentMethod: activePaymentMethod
        });

		if (statusOf(result) === "SUCCESS") {
		    $("simulationControls").classList.add("hidden");
		    $("clearanceArea").classList.add("hidden");

		    if (result.receipt) {
		        renderReceipt(result.receipt);
		        $("checkoutReceiptContent").innerHTML =
		            $("receiptContent").innerHTML;
		        showWizardStep(4);
		    } else {
		        await viewReceipt(activePaymentId, true, true);
		    }
				} else if (activePaymentMethod === "CHEQUE_DD") {
            $("simulationControls").classList.add("hidden");
            $("clearanceArea").classList.remove("hidden");
        } else {
            $("clearanceArea").classList.add("hidden");
            $("simulationControls").classList.remove("hidden");
        }

        await loadPayments();
    } catch (error) {
        showMessage("paymentMessage", error.message, "error");
    } finally {
        setButtonBusy(button, false);
        updateCreateButton();
    }
});

/* --------------------------------------------------
   Payment result and simulation
-------------------------------------------------- */

function showPaymentResult(payment) {
    $("activePayment").classList.remove("hidden");

    $("activePaymentTitle").textContent =
        `Payment #${paymentIdOf(payment) ?? "—"}`;

    const status = statusOf(payment);

    $("activePaymentStatus").textContent = status;
    $("activePaymentStatus").className =
        `status-badge status-${status.toLowerCase().replace(/_/g, "-")}`;

    $("activePaymentDetails").innerHTML = `
        <div><span>Payment ID</span>
            <strong>${escapeHtml(paymentIdOf(payment) ?? "—")}</strong></div>
        <div><span>Customer ID</span>
            <strong>${escapeHtml(payment.customerId ?? currentCustomer?.id ?? "—")}</strong></div>
        <div><span>Method</span>
            <strong>${escapeHtml(payment.paymentMethod ?? selectedMethod)}</strong></div>
        <div><span>Amount</span>
            <strong>${money(payment.amount ?? currentCustomer?.paymentAmount)}</strong></div>
        <div><span>Transaction reference</span>
            <strong>${escapeHtml(payment.transactionReference ?? "Generated after successful simulation")}</strong></div>
        <div><span>Clearance</span>
            <strong>${escapeHtml(payment.clearanceStatus ?? "—")}</strong></div>`;

    showMessage(
        "resultMessage",
        payment.notice || "Demo result only; no real money was transferred.",
        "info"
    );
}

function hidePaymentResult() {
    $("activePayment").classList.add("hidden");
    $("simulationControls").classList.add("hidden");
    $("clearanceArea").classList.add("hidden");

    activePaymentId = null;
    activePaymentMethod = "";
}


async function simulatePayment(outcome) {
    if (!activePaymentId) {
        showMessage("resultMessage", "No active payment found.", "error");
        return;
    }

    const buttons = [
        $("simulateSuccessButton"),
        $("simulateFailureButton")
    ];

    buttons.forEach(button => button.disabled = true);

    try {
        const result = await apiRequest(
            `${API.demo}/${encodeURIComponent(activePaymentId)}/complete`,
            {
                method: "POST",
                body: JSON.stringify({
                    simulationOutcome: outcome
                })
            }
        );

        const payment = result.payment || result;

        if (bookingCheckout && window.opener) {
            window.opener.postMessage({
                type: "payflow-payment-result",
                bookingReference: bookingCheckout.bookingReference,
                paymentAttemptId: bookingCheckout.paymentAttemptId,
                paymentStatus: statusOf(payment),
                paymentId: paymentIdOf(payment) ?? activePaymentId,
                paymentMethod: payment.paymentMethod || activePaymentMethod,
                receipt: result.receipt || null
            }, bookingCheckout.returnOrigin);
        }

        showPaymentResult({
            ...payment,
            paymentId: paymentIdOf(payment) ?? activePaymentId
        });

        $("simulationControls").classList.add("hidden");

        if (statusOf(payment) === "SUCCESS") {
            showMessage(
                "resultMessage",
                "Payment successful! Generating your receipt...",
                "success"
            );

            // Automatically fetch and display the receipt.
            await viewReceipt(activePaymentId, true);

            await loadPayments();

            // Scroll to the receipt so the user sees it immediately.
            if (!$("receiptPanel").classList.contains("hidden")) {
                $("receiptPanel").scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        } else {
            hideReceipt();

            showMessage(
                "resultMessage",
                result.message || "Demo payment marked as failed.",
                "error"
            );

            await loadPayments();
        }

    } catch (error) {
        showMessage("resultMessage", error.message, "error");
        buttons.forEach(button => button.disabled = false);
    }
}

$("simulateSuccessButton").addEventListener(
    "click",
    () => simulatePayment("SUCCESS")
);

$("simulateFailureButton").addEventListener(
    "click",
    () => simulatePayment("FAILED")
);

async function updateChequeClearance(decision) {
    if (!activePaymentId) return;

    const buttons = [
        $("clearChequeButton"),
        $("rejectChequeButton")
    ];

    buttons.forEach(button => button.disabled = true);

    try {
        const result = await apiRequest(
            `${API.demo}/${encodeURIComponent(activePaymentId)}/clearance`,
            {
                method: "POST",
                body: JSON.stringify({ decision })
            }
        );

        const payment = result.payment || result;

        showPaymentResult({
            ...payment,
            paymentId: paymentIdOf(payment) ?? activePaymentId
        });

        $("clearanceArea").classList.add("hidden");

        if (statusOf(payment) === "SUCCESS") {
			await viewReceipt(activePaymentId, true, true);
        } else {
            showMessage(
                "resultMessage",
                result.message || "Clearance result updated.",
                decision === "REJECTED" ? "error" : "info"
            );
        }

        await loadPayments();
    } catch (error) {
        showMessage("resultMessage", error.message, "error");
        buttons.forEach(button => button.disabled = false);
    }
}

$("clearChequeButton").addEventListener(
    "click",
    () => updateChequeClearance("CLEARED")
);

$("rejectChequeButton").addEventListener(
    "click",
    () => updateChequeClearance("REJECTED")
);

/* --------------------------------------------------
   Payment history
-------------------------------------------------- */

async function loadPayments() {
    showMessage("historyMessage", "Loading payments...", "info");

    try {
        const data = await apiRequest(API.payments);

        paymentHistory = Array.isArray(data)
            ? data
            : Array.isArray(data.content)
                ? data.content
                : [];

        renderPayments();
        showMessage("historyMessage", "Payment history updated.", "success");
    } catch (error) {
        showMessage("historyMessage", error.message, "error");

        $("paymentsTableBody").innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    Unable to load payments: ${escapeHtml(error.message)}
                </td>
            </tr>`;
    }
}

function renderPayments() {
    const successful = paymentHistory.filter(
        payment => statusOf(payment) === "SUCCESS"
    );

    const successfulAmount = successful.reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0
    );

    $("totalPayments").textContent = paymentHistory.length;
    $("successfulPayments").textContent = successful.length;
    $("otherPayments").textContent =
        paymentHistory.length - successful.length;
    $("successfulAmount").textContent = money(successfulAmount);

    $("historyCount").textContent =
        `${paymentHistory.length} payment${paymentHistory.length === 1 ? "" : "s"}`;

    if (paymentHistory.length === 0) {
        $("paymentsTableBody").innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">No payments found.</td>
            </tr>`;
        return;
    }

    $("paymentsTableBody").innerHTML = paymentHistory.map(payment => {
        const id = paymentIdOf(payment);
        const status = statusOf(payment);

        return `
            <tr>
                <td>#${escapeHtml(id ?? "—")}</td>
                <td>${escapeHtml(payment.customerId ?? "—")}</td>
                <td>${escapeHtml(payment.paymentMethod ?? "—")}</td>
                <td>${money(payment.amount)}</td>
                <td>
                    <span class="status-badge status-${status.toLowerCase().replace(/_/g, "-")}">
                        ${escapeHtml(status)}
                    </span>
                </td>
                <td>${escapeHtml(payment.clearanceStatus ?? "—")}</td>
                <td>${escapeHtml(formatDate(payment.createdAt))}</td>
                <td>
                    ${status === "SUCCESS" && id
                        ? `<button type="button" class="table-action"
                            data-receipt-id="${escapeHtml(id)}">View receipt</button>`
                        : `<span class="muted">—</span>`}
                </td>
            </tr>`;
    }).join("");

    $("paymentsTableBody")
        .querySelectorAll("[data-receipt-id]")
        .forEach(button => {
            button.addEventListener("click", () => {
                viewReceipt(button.dataset.receiptId);
            });
        });
}

/* --------------------------------------------------
   Receipts
-------------------------------------------------- */



async function viewReceipt(
    paymentId,
    showErrors = true,
    showInCheckout = false
) {
    try {
        const receipt = await apiRequest(
            `${API.receipts}/payment/${encodeURIComponent(paymentId)}`
        );

        renderReceipt(receipt);

        if (showInCheckout) {
            // Put the receipt inside the checkout popup.
            $("checkoutReceiptContent").innerHTML =
                $("receiptContent").innerHTML;

            // Automatically switch to Step 4.
            openPaymentWizard();
            showWizardStep(4);
        }

        showMessage(
            showInCheckout ? "resultMessage" : "historyMessage",
            "Receipt generated and displayed successfully.",
            "success"
        );

        return true;
    } catch (error) {
        if (showErrors) {
            showMessage(
                "resultMessage",
                `Payment succeeded, but the receipt could not be loaded: ${error.message}`,
                "error"
            );
        }

        return false;
    }
}


function renderReceipt(receipt) {
    $("receiptPanel").classList.remove("hidden");

    $("receiptContent").innerHTML = `
        <div class="receipt-paper">
            <div class="receipt-brand">
                <span class="brand-icon">P</span>
                <div>
                    <h3>PayFlow</h3>
                    <p>Payment receipt · Demo gateway</p>
                </div>
            </div>

            <div class="receipt-success">
                Payment successful (demo)
            </div>

            <div class="receipt-number">
                <span>Receipt number</span>
                <strong>${escapeHtml(receipt.receiptNumber ?? "—")}</strong>
            </div>

            <div class="receipt-grid">
                <span>Payment ID</span>
                <strong>${escapeHtml(receipt.paymentId ?? "—")}</strong>
                <span>Customer ID</span>
                <strong>${escapeHtml(receipt.customerId ?? "—")}</strong>
                <span>Customer name</span>
                <strong>${escapeHtml(receipt.customerName ?? "—")}</strong>
                <span>Email</span>
                <strong>${escapeHtml(receipt.customerEmail ?? "—")}</strong>
                <span>Mobile</span>
                <strong>${escapeHtml(receipt.mobileNumber ?? "—")}</strong>
                <span>Payment method</span>
                <strong>${escapeHtml(receipt.paymentMethod ?? "—")}</strong>
                <span>Transaction reference</span>
                <strong>${escapeHtml(receipt.transactionReference ?? "—")}</strong>
                <span>Generated at</span>
                <strong>${escapeHtml(formatDate(receipt.generatedAt))}</strong>
            </div>

            <div class="receipt-total">
                <span>Amount</span>
                <strong>${money(receipt.amount)}</strong>
            </div>

            <p class="receipt-disclaimer">
                This receipt belongs to a demo application and is not proof
                of a real bank transfer.
            </p>
        </div>`;

    $("receiptPanel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function hideReceipt() {
    $("receiptPanel").classList.add("hidden");
    $("receiptContent").innerHTML = "";
}


$("refreshPaymentsButton").addEventListener("click", loadPayments);
$("closeReceiptButton").addEventListener("click", hideReceipt);
$("printReceiptButton").addEventListener("click", () => window.print());

// Step 4: Receipt buttons inside the checkout popup
$("checkoutPrintReceiptButton").addEventListener("click", () => {
    window.print();
});

$("checkoutCloseReceiptButton").addEventListener("click", () => {
    closePaymentWizard();
    showWizardStep(1);
});

/* --------------------------------------------------
   Initialize dashboard
-------------------------------------------------- */

function configureBookingCheckout() {
    if (!bookingCheckout) return;

    $("paymentAmount").value = bookingCheckout.amount;
    $("paymentAmount").readOnly = true;
    $("openPaymentModal").textContent = `Pay ${bookingCheckout.title} Advance`;
    document.querySelector("#customer-information .section-title h2").textContent =
        "Advance Payment Details";
    document.querySelector("#customer-information .section-title p:last-child").textContent =
        `Booking #${bookingCheckout.bookingReference} · ${bookingCheckout.title} advance`;
    $("registerButton").textContent = `Continue to verification · ${bookingCheckout.title}`;
    $("createPaymentButton").textContent = `Pay ${bookingCheckout.title} Advance`;
    document.querySelectorAll('input[name="paymentMethod"][value="CASH"], input[name="paymentMethod"][value="CHEQUE_DD"]')
        .forEach(input => input.closest(".method-card")?.classList.add("hidden"));

    window.addEventListener("message", event => {
        if (
            event.origin !== bookingCheckout.returnOrigin ||
            event.source !== window.opener ||
            event.data?.type !== "zorevi-checkout-init" ||
            String(event.data.bookingReference || "") !== bookingCheckout.bookingReference
        ) return;

        const customer = event.data.customer || {};
        $("fullName").value = customer.fullName || "";
        $("email").value = customer.email || "";
        $("mobileNumber").value = customer.mobileNumber || "";
    });

    openPaymentWizard();
    if (window.opener) {
        window.opener.postMessage({
            type: "payflow-ready",
            bookingReference: bookingCheckout.bookingReference,
            paymentAttemptId: bookingCheckout.paymentAttemptId
        }, bookingCheckout.returnOrigin);
    }
}

resetVerification();
showWizardStep(1);
loadPayments();
configureBookingCheckout();
