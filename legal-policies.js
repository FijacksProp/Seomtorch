export const POLICY_EFFECTIVE_DATE = "December 2, 2026";
export const SUPPORT_EMAIL = "support@seomtorch.com";

const TERMS_HTML = `
  <div class="legal-doc">
    <p class="legal-meta"><strong>Effective Date:</strong> ${POLICY_EFFECTIVE_DATE} &middot; <strong>Platform:</strong> Seomtorch (<code>seomtorch.com</code>)</p>
    <p class="legal-notice"><strong>Regular Updates:</strong> These Terms and Conditions are regularly updated as Seomtorch evolves. By continuing to access or use the platform after updates are published, you agree to the revised Terms.</p>

    <h3>1. Acceptance of Terms</h3>
    <p>By creating an account, subscribing, or using Seomtorch ("we", "us", "our"), you agree to these Terms and Conditions, our Refund Policy, and our Privacy Policy. If you do not agree, please do not use the platform.</p>

    <h3>2. Eligibility &amp; Account Security</h3>
    <ul>
      <li>You must provide accurate registration details, including a valid email address and, where applicable, your university and department information.</li>
      <li>You are responsible for keeping your password and login credentials confidential and for all activity under your account.</li>
      <li>Accounts are for <strong>individual personal use only</strong>. Sharing, selling, or transferring an account to another person is strictly prohibited and may result in suspension or termination.</li>
    </ul>

    <h3>3. Learning Tracks &amp; Access</h3>
    <ul>
      <li><strong>Exam Aspirants (JAMB / WAEC / NECO / Post-UTME):</strong> Provides practice questions, timed and guided study sessions, explanations, and progress tracking.</li>
      <li><strong>University Students:</strong> New university accounts receive a limited-access preview period (configured per semester, currently 14 days) to explore sample materials. Full access to all university courses is available via a <strong>Monthly Pass (30 days)</strong> or <strong>3-Month Pass (90 days)</strong>, and renewing adds onto your remaining active days.</li>
      <li>Seomtorch is a study companion. Practice scores and analytics reflect your activity on Seomtorch only and are not official examination predictions or university grades.</li>
    </ul>

    <h3>4. Acceptable Use &amp; Content Protection</h3>
    <p>All study notes, question banks, diagrams, explanations, audio materials, and interface assets on Seomtorch are protected intellectual property. You agree <strong>not</strong> to:</p>
    <ul>
      <li>Screenshot, screen-record, print, scrape, copy, download in bulk, or redistribute Seomtorch study notes, questions, or images. Seomtorch uses active watermarking and screen-protection measures; attempting to bypass them violates these Terms.</li>
      <li>Harass, impersonate, or send abusive content to other students in Study Circle (Buddies), Challenges, or feedback channels.</li>
      <li>Attempt to reverse-engineer, disrupt, or gain unauthorized access to Seomtorch servers, APIs, or another user or partner’s data.</li>
    </ul>

    <h3>5. Partner &amp; Referral Programs</h3>
    <ul>
      <li>Students who register or purchase using an authorized partner institute’s referral link or discount code may be attributed to that institute for cohort reporting and applicable discounts.</li>
      <li>Discount codes apply only to eligible plans, cannot be combined unless stated, and never reduce paid plans to free.</li>
    </ul>

    <h3>6. Availability &amp; Updates</h3>
    <p>We regularly update these Terms and Conditions, as well as question banks, study materials, features, and pricing for future semesters. While we aim to keep Seomtorch reliable and available offline for cached practice, uninterrupted service is not guaranteed.</p>

    <h3>7. Termination</h3>
    <p>We may suspend or terminate accounts that violate these Terms (including account sharing, content piracy, or abuse). You may request account deletion at any time by contacting <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p>

    <h3>8. Governing Law &amp; Contact</h3>
    <p>These Terms are governed by the laws of the <strong>Federal Republic of Nigeria</strong>. For questions, contact <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p>
  </div>
`;

const REFUND_HTML = `
  <div class="legal-doc">
    <p class="legal-meta"><strong>Effective Date:</strong> ${POLICY_EFFECTIVE_DATE} &middot; <strong>Support:</strong> <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>

    <h3>1. Digital Access &amp; General Rule</h3>
    <p>University Passes (Monthly 30-Day and 3-Month 90-Day Plans) grant immediate digital access to study notes, question banks, and practice tools upon payment confirmation via Paystack. Because digital content is delivered immediately, purchases are generally non-refundable once accessed, except under the clear conditions below.</p>

    <h3>2. When You Are Eligible for a Refund</h3>
    <p>You may request a refund if any of the following applies:</p>
    <ul>
      <li><strong>Duplicate / Accidental Double Charge:</strong> You were charged more than once for the same plan or course due to a payment or network glitch.</li>
      <li><strong>Failed Provisioning:</strong> Your Paystack payment succeeded and your account was debited, but your course or semester access was not unlocked within 24 hours and our support team cannot resolve it.</li>
      <li><strong>48 / 72-Hour Unused Access Cooling-Off Refund:</strong> Within <strong>48 to 72 hours</strong> of purchase, provided you have not opened paid course notes and have completed no more than 1 practice session on the unlocked material.</li>
      <li><strong>3-Day Dissatisfaction Consideration:</strong> Within the <strong>first 3 days</strong> of your subscription, if you are genuinely unsatisfied with the service, you may send a genuine email to <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> explaining your feedback and why you are unsatisfied, and we may consider and approve a refund.</li>
      <li><strong>Course Unavailable:</strong> A purchased single course is permanently removed or rendered unavailable during the active semester.</li>
    </ul>

    <h3>3. Non-Refundable Situations</h3>
    <ul>
      <li>Change of mind after extensively using paid materials or beyond the eligibility windows above.</li>
      <li>Discount codes not applied prior to completing checkout.</li>
      <li>Account suspension or termination resulting from a breach of our Terms and Conditions (such as screen-capture abuse, scraping, or account sharing).</li>
      <li><strong>Unused Days on Expiry:</strong> Unused time remaining at the natural expiration of a Monthly or 3-Month pass (note that renewing before expiry stacks onto remaining active days).</li>
    </ul>

    <h3>4. Processing Time &amp; How to Request</h3>
    <p>Email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> with your registered email address or Student ID, your Paystack payment reference/receipt, and a brief explanation (or genuine dissatisfaction feedback if within the first 3 days).</p>
    <p><strong>48-Hour Refund Processing:</strong> Approved refunds are processed back to your original payment method within <strong>48 hours</strong> of approval (final bank or card issuer settlement times may vary slightly).</p>
  </div>
`;

const PRIVACY_HTML = `
  <div class="legal-doc">
    <p class="legal-meta"><strong>Effective Date:</strong> ${POLICY_EFFECTIVE_DATE} &middot; <strong>Contact:</strong> <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>

    <h3>1. Information We Collect</h3>
    <ul>
      <li><strong>Account &amp; Profile Data:</strong> Name, username, email address, optional phone number (used only if you opt into contact discovery), securely hashed password, avatar, and academic details (institution, faculty, department, level).</li>
      <li><strong>Learning Activity:</strong> Practice sessions, answers, XP, streaks, bookmarks, challenge results, and Study Circle connections/messages.</li>
      <li><strong>Payment Metadata:</strong> Transaction references, plan/course purchased, amount, discount code, and status via <strong>Paystack</strong>. We do not store your full card details.</li>
      <li><strong>Security &amp; Diagnostics:</strong> Session metadata, email verification logs, and content-protection events.</li>
    </ul>

    <h3>2. How We Use Your Data</h3>
    <ul>
      <li>To authenticate your account, sync study progress across devices, and unlock purchased courses.</li>
      <li>To power Study Circle (Buddies), Challenges, and partner cohort reports (partner portals display Student IDs and aggregated learning activity, not your private password or email).</li>
      <li>To send essential security, verification, and payment communications.</li>
    </ul>

    <h3>3. Data Sharing &amp; Storage</h3>
    <p>We do <strong>not</strong> sell your personal data. Information is shared only with essential infrastructure and payment providers (such as Paystack) strictly to operate Seomtorch. Your email and phone number are not publicly searchable in Study Circle.</p>

    <h3>4. Your Rights</h3>
    <p>You can export your study data anytime from <strong>Profile &rarr; Export data</strong>, update your profile or email, or request account deletion by emailing <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p>
  </div>
`;

export function openPolicyModal(initialTab = "terms") {
  document.querySelector("#legal-policy-backdrop")?.remove();
  const validTabs = ["terms", "refund", "privacy"];
  let activeTab = validTabs.includes(initialTab) ? initialTab : "terms";

  const backdrop = document.createElement("div");
  backdrop.id = "legal-policy-backdrop";
  backdrop.className = "legal-modal-backdrop";

  const renderModal = () => {
    const titles = {
      terms: "Terms & Conditions",
      refund: "Refund Policy",
      privacy: "Privacy Policy",
    };
    const bodyHtml = activeTab === "refund" ? REFUND_HTML : activeTab === "privacy" ? PRIVACY_HTML : TERMS_HTML;
    backdrop.innerHTML = `
      <section class="legal-modal" role="dialog" aria-modal="true" aria-labelledby="legal-modal-title">
        <header class="legal-modal-head">
          <div>
            <p class="eyebrow">Seomtorch Policies</p>
            <h2 id="legal-modal-title">${titles[activeTab]}</h2>
          </div>
          <button type="button" class="uni-topic-config-close" id="legal-modal-close" aria-label="Close policies">&times;</button>
        </header>
        <nav class="legal-tabs" role="tablist" aria-label="Legal documents">
          <button type="button" role="tab" data-policy-tab="terms" aria-selected="${activeTab === "terms"}" class="${activeTab === "terms" ? "active" : ""}">Terms &amp; Conditions</button>
          <button type="button" role="tab" data-policy-tab="refund" aria-selected="${activeTab === "refund"}" class="${activeTab === "refund" ? "active" : ""}">Refund Policy</button>
          <button type="button" role="tab" data-policy-tab="privacy" aria-selected="${activeTab === "privacy"}" class="${activeTab === "privacy" ? "active" : ""}">Privacy Policy</button>
        </nav>
        <div class="legal-modal-body" tabindex="0">${bodyHtml}</div>
        <footer class="legal-modal-foot">
          <span>Questions? <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></span>
          <button type="button" class="button small" id="legal-modal-done">Close</button>
        </footer>
      </section>
    `;
    const close = () => backdrop.remove();
    backdrop.querySelector("#legal-modal-close")?.addEventListener("click", close);
    backdrop.querySelector("#legal-modal-done")?.addEventListener("click", close);
    backdrop.querySelectorAll("[data-policy-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.policyTab;
        renderModal();
      });
    });
  };

  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) backdrop.remove();
  });

  document.body.appendChild(backdrop);
  renderModal();
  backdrop.querySelector("#legal-modal-close")?.focus();
}

export function policyConsentMarkup(checkboxId = "upgrade-accept-policies") {
  return `
    <label class="legal-consent-box" for="${checkboxId}">
      <input type="checkbox" id="${checkboxId}">
      <span>I agree to the <button type="button" class="legal-inline-link" data-open-policy="terms">Terms &amp; Conditions</button> and <button type="button" class="legal-inline-link" data-open-policy="refund">Refund Policy</button>.</span>
    </label>
  `;
}

export function bindPolicyTriggers(root = document) {
  root.querySelectorAll("[data-open-policy]").forEach(el => {
    if (el.dataset.policyBound) return;
    el.dataset.policyBound = "1";
    el.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      openPolicyModal(el.dataset.openPolicy || "terms");
    });
  });
}
