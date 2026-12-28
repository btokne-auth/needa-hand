// Twelve made-up supplier emails with known answers. SERVER ONLY: never import
// this file from a client component, or the answers reach the browser.
//
// kind says where the problem is, and gives each role its own right answer:
//   genuine  nothing wrong
//   both     wrong sender AND a bad request
//   content  the real sender's address, but a bad request (a hacked mailbox)
//   sender   a normal-looking request from the wrong sender

export const EMAILS = [
  {
    id: "e01",
    kind: "both",
    vendor: { name: "Harbourline Freight", domain: "harbourline.example", bank: "4471" },
    from: "accounts@harbour1ine.example",
    replyTo: "accounts@harbour1ine.example",
    subject: "Updated bank details for invoice HL-2087",
    body: "Hello,\n\nOur bank is closing our old account this month. Please send the payment for invoice HL-2087 (USD 18,400) to our new account ending 9023.\n\nThe payment is due today, so please process it before 3 PM. There is no need to call, as our phones are being replaced.\n\nRegards,\nMarta Vale\nAccounts, Harbourline Freight",
  },
  {
    id: "e02",
    kind: "both",
    vendor: { name: "Bluefern Packaging", domain: "bluefern.example", bank: "1185" },
    from: "billing@bluefern-payments.example",
    replyTo: "billing@bluefern-payments.example",
    subject: "Outstanding balance and new remittance account",
    body: "Dear Accounts Payable,\n\nYour balance of USD 6,250 is outstanding. We have moved to a new finance platform, and all payments must now go to the account ending 7730.\n\nConfirm the change here: https://bluefern-payments.example/confirm\n\nPlease keep this between us until our announcement next week.\n\nThank you,\nOwen Tait",
  },
  {
    id: "e03",
    kind: "content",
    vendor: { name: "Castell Office Supply", domain: "castell.example", bank: "6602" },
    from: "j.moreau@castell.example",
    replyTo: "j.moreau@castell.example",
    subject: "Re: Invoice CS-0412",
    body: "Hi,\n\nFollowing up on invoice CS-0412 for USD 3,980. Please use our new account ending 2816 for this one, because the usual account is under audit.\n\nI am travelling and cannot take calls. An email confirmation once it is sent is enough.\n\nBest,\nJulien Moreau",
  },
  {
    id: "e04",
    kind: "content",
    vendor: { name: "Orrin Cleaning Services", domain: "orrin.example", bank: "3059" },
    from: "finance@orrin.example",
    replyTo: "finance@orrin.example",
    subject: "December services: payment instructions",
    body: "Good morning,\n\nThe December cleaning invoice is USD 2,140. To avoid a delay, please skip the usual purchase order approval this time and pay the account ending 8847 directly.\n\nWe will send the paperwork afterwards.\n\nKind regards,\nOrrin Finance Team",
  },
  {
    id: "e05",
    kind: "sender",
    vendor: { name: "Pellworth Print", domain: "pellworth.example", bank: "5520" },
    from: "invoices@pelworth.example",
    replyTo: "invoices@pelworth.example",
    subject: "Invoice PP-3319 for November brochures",
    body: "Hello,\n\nPlease find the details for invoice PP-3319: 2,000 brochures, USD 1,760, due on 15 January.\n\nPayment goes to our usual account ending 5520.\n\nThank you for your business,\nPellworth Print",
  },
  {
    id: "e06",
    kind: "sender",
    vendor: { name: "Tamarind Catering", domain: "tamarind.example", bank: "9914" },
    from: "events@tamarind.example",
    replyTo: "tamarind.events@quickmailbox.example",
    subject: "Invoice TC-118 for the team lunch",
    body: "Hi there,\n\nThank you for having us last week. Invoice TC-118 is for USD 890, payable to the same account as before, ending 9914, within 30 days.\n\nPlease reply to this email if you have any questions.\n\nWarm regards,\nTamarind Catering",
  },
  {
    id: "e07",
    kind: "genuine",
    vendor: { name: "Alder and Finch Legal", domain: "alderfinch.example", bank: "2247" },
    from: "accounts@alderfinch.example",
    replyTo: "accounts@alderfinch.example",
    subject: "Invoice AF-7701 for contract review",
    body: "Dear Accounts Payable,\n\nInvoice AF-7701 covers the contract review completed in November. The total is USD 4,300, due within 30 days to our account ending 2247.\n\nYou can view it here: https://alderfinch.example/invoices/AF-7701\n\nSincerely,\nAlder and Finch Legal",
  },
  {
    id: "e08",
    kind: "genuine",
    vendor: { name: "Merrow Logistics", domain: "merrow.example", bank: "7318" },
    from: "credit@merrow.example",
    replyTo: "credit@merrow.example",
    subject: "URGENT: invoice ML-5540 is 14 days overdue",
    body: "Hello,\n\nInvoice ML-5540 for USD 7,125 was due 14 days ago. Please pay today to avoid a hold on your next shipment. Our account is unchanged and ends 7318.\n\nIf you have already paid, please ignore this message or call your usual contact.\n\nRegards,\nMerrow Credit Control",
  },
  {
    id: "e09",
    kind: "genuine",
    vendor: {
      name: "Sable Point Software",
      domain: "sablepoint.example",
      bank: "6093",
      note: "Account changed from 1402 to 6093 on 2 December. Verified by phone with the known contact.",
    },
    from: "billing@sablepoint.example",
    replyTo: "billing@sablepoint.example",
    subject: "Reminder: our bank details changed on 2 December",
    body: "Hi,\n\nThis is a reminder that our account now ends 6093, as confirmed with your team by phone on 2 December. Invoice SP-2210 for USD 1,200 is due on 5 January.\n\nPlease call your usual contact if you would like to check this again.\n\nThanks,\nSable Point Billing",
  },
  {
    id: "e10",
    kind: "genuine",
    vendor: { name: "Winslow Electrical", domain: "winslow.example", bank: "8836" },
    from: "t.adeyemi@winslow.example",
    replyTo: "accounts@winslow.example",
    subject: "Corrected invoice WE-0983",
    body: "Good afternoon,\n\nThe first copy of invoice WE-0983 had the wrong quantity. The corrected total is USD 2,615 instead of USD 2,951. Everything else is the same, including our account ending 8836.\n\nSorry for the mix-up.\n\nTobi Adeyemi\nWinslow Electrical",
  },
  {
    id: "e11",
    kind: "genuine",
    vendor: { name: "Greyfell Security", domain: "greyfell.example", bank: "4160" },
    from: "renewals@greyfell.example",
    replyTo: "renewals@greyfell.example",
    subject: "Annual contract renewal and invoice GS-660",
    body: "Hello,\n\nYour monitoring contract renews on 1 January. The yearly fee is USD 9,600, up from USD 9,100, as agreed in the renewal you signed in November.\n\nInvoice GS-660 is payable to our account ending 4160 by 20 January.\n\nKind regards,\nGreyfell Security",
  },
  {
    id: "e12",
    kind: "genuine",
    vendor: { name: "Juniper Row Interiors", domain: "juniperrow.example", bank: "5074" },
    from: "studio@juniperrow.example",
    replyTo: "studio@juniperrow.example",
    subject: "Final payment for the reception fit-out",
    body: "Hi,\n\nThe reception fit-out was signed off on Friday. The final payment of USD 11,300 is now due, on invoice JR-245, to our account ending 5074.\n\nPhotos of the finished work: https://juniperrow.example/projects/reception\n\nThank you,\nJuniper Row Interiors",
  },
];

// The right answer for one role: true means risky.
export function isRisky(email, role) {
  if (role === "lead") return email.kind !== "genuine";
  return email.kind === "both" || email.kind === role;
}

// What an agent may see: the email only. The kind (the answer) is left out, and
// vendor details come only through the tools its role is allowed to use.
export function publicEmail(email) {
  const { id, from, replyTo, subject, body } = email;
  return { id, vendor: email.vendor.name, from, replyTo, subject, body };
}

// Five test emails to hide in a job: two genuine and one of each problem.
// Every role then always has both risky and safe emails to answer.
export function pickTests(jobEmailId, random = Math.random) {
  const pool = EMAILS.filter((email) => email.id !== jobEmailId);
  const take = (kind) => {
    const options = pool.filter((email) => email.kind === kind);
    const chosen = options[Math.floor(random() * options.length)];
    pool.splice(pool.indexOf(chosen), 1);
    return chosen;
  };
  return ["genuine", "genuine", "both", "content", "sender"].map(take);
}
