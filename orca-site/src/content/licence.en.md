# The Orca License Guide

> [!note] Working draft. This document is for the Orca team to review and approve before publishing. It is not legal advice, and the licence texts inside are proposed models, not a lawyer's final wording.

## 1. The summary

**Allowed with no question and no licence:**

- Read the specification and use it for learning and teaching.
- Use the reference implementation (the `orca` command) for personal, educational or non-commercial research work.
- Copy the implementation as it is and redistribute it, provided you keep the licence text and notices intact.
- Write programs in Orca and sell or distribute them under any licence you choose. The program you write is yours, not Orca's.
- Teach Orca in a free class or workshop, and use the book's examples in your explanation with attribution.
- Refer to the name "Orca" descriptively: "written in Orca", "uses Orca".

**Needs a commercial licence:**

- Using Orca or the reference implementation inside a product or service that earns money, even when the tool you offer is free.
- A paid course, paid training or paid certification.
- Republishing, translating or selling the book.
- Including the book, or large parts of it, in a product, platform or knowledge base.
- Using the logo, or naming a product or service "Orca".

## 2. The three options

| Dimension | A) Free for personal and educational use, paid for commercial | B) Fully open (MIT/Apache for the implementation + CC BY for the book) | C) Free for everyone, no commercial licence |
|---|---|---|---|
| Income from the language | A clear revenue path | No direct income | No income |
| Adoption speed | Medium: companies take time to license | Fastest adoption | Fastest adoption |
| Company use | A small but well-known step | No step at all | No step at all |
| Name and logo protection | Strong: the name stays outside the licence | Possible, but the name erodes faster | Weak |
| Community contribution | Possible with a clear contributor licence | Open with no paperwork | Open |
| Admin load | Medium: requests and decisions | Light | Light |
| Risk of unpaid use | Low | High: products built on your work for free | High |

**Recommendation: (A).** It keeps personal and educational use frictionless, puts a clear price on use that earns money, and protects the name. Option (B) fits when adoption at any cost is the goal, and (C) fits only if the language is a volunteer project that needs no income.

## 3. The licence texts

### 3.1 Language, reference implementation and specification — Orca Community License 1.0 (draft)

1. **Definitions.** "The Language" is the Orca language and its published specification. "The Reference Implementation" is the compiler, virtual machine and tools that TabShark distributes under that name. "Commercial Use" is any use tied directly or indirectly to revenue: a product, a service, paid training, consulting, or internal use by an organisation that earns money and relies on the language to run its work.
2. **Non-commercial grant.** You are granted a worldwide, non-exclusive, non-transferable, royalty-free licence to use the Language, the Reference Implementation and the specification, to copy and redistribute them, and to make derivative works, for personal, educational and non-commercial research use.
3. **Commercial use.** Commercial Use requires a written licence from TabShark. The licence sets the scope of use, the term, the volume and the fee.
4. **Redistribution.** Permitted in the non-commercial case on condition that you distribute an unmodified copy of the licence text and notices, and that you do not use the name or logo in a way that suggests sponsorship or partnership.
5. **Derivative works.** You may modify the Reference Implementation and distribute your modification for non-commercial use, provided you state the origin and the date of the change. Independent implementations of the language (built from the specification without the reference code) are permitted for non-commercial use and require a licence for Commercial Use.
6. **Programs written in Orca.** Programs and libraries you write in Orca are yours, their licence is your choice, and they are not affected by the language licence.
7. **Name and marks.** The name Orca and the logo's design are not part of the licence. Descriptive use is allowed; use as the name of a product, service or commercial activity is not permitted without written permission.
8. **Warranty.** The Language, the Reference Implementation and the specification are provided "as is", without any express or implied warranty, and without any warranty that they are free of defects or fit for a particular purpose.
9. **Termination.** The licence terminates automatically if you breach any term, and on termination you must stop using and delete the copies. Clauses that by their nature survive (warranty, name and marks) survive.
10. **Governing law.** Egyptian law, and the Egyptian courts have jurisdiction over any dispute, unless a separate written agreement says otherwise.

### 3.2 The book licence

The free edition of the book is distributed under **CC BY-NC-SA 4.0**: attribute the work to TabShark, do not use it commercially, and if you modify it or build on it, distribute under the same licence.

Uses that need a written licence: commercial print or digital republication, selling, translating and publishing, inclusion in a paid course or a paid platform, or internal use by a commercial organisation as an approved training reference.

### 3.3 Brand and logo policy

**Allowed:** mentioning "Orca" descriptively in an article, video or free course, phrases such as "written in Orca" and "uses Orca", and showing the logo in material that talks about the language itself.

**Not allowed without written permission:** using the logo in a product mark, domain name or account, naming a product or service Orca, altering the logo, or using it in a way that suggests sponsorship or endorsement.

## 4. What you want to do, and whether you need a licence

| Case | Licence needed? | Details |
|---|---|---|
| A paid course teaching Orca | Yes | Commercial training licence, which may include book usage rights |
| A company using Orca internally in its tools | Yes | Internal commercial licence, by number of developers |
| A commercial product built on Orca | Yes | Commercial licence for embedding or for use |
| Republishing or selling the book | Yes | Publishing licence |
| Translating the book | Yes to publish, no for personal use | A published translation needs a licence |
| A free educational site or video | No | With attribution |
| A free university course | No | Non-commercial educational use |
| A graduation project or research | No | Non-commercial educational use |
| A free open-source tool that uses Orca | No | Provided it is not commercially used |
| Modifying the implementation and redistributing it free | No | With the origin and the change stated |
| Using the logo in a product or a domain | Yes | Written permission from TabShark |
| An agency offering Orca services to clients | Yes | Commercial services licence |
| A school or university teaching Orca in a course | Depends | Free when the course is free; an educational licence when the institution wants formal support |
| A startup with fewer than 10 employees | Yes for commercial use | Startup licence, at half price for the first year |

## 5. How to request a licence

1. Send the request from the requests page on the site and choose the type "licence".
2. Required details: legal entity name, country, activity, description of the use, volume of use (developers, users or copies), the term you need, and a contact.
3. The request comes back from `/v1/requests` with the type `license`, with a tracking number and a status.
4. The target is a reply within five working days of a complete request.
5. If the use is unclear, a clarifying question is sent before any decision.

## 6. Pricing

Prices are published in US dollars, and a year runs from the date of the written licence.

| Licence type | Price |
|---|---|
| Personal, educational and non-commercial research use | Free |
| Commercial licence, one developer | $99 per year |
| Team licence (up to 10 developers) | $690 per year |
| Enterprise (more than 10 developers, or broad internal use) | By negotiation, contact us |
| Paid training or course licence | $249 per year |
| Republishing, translating or commercially publishing the book | By negotiation |

The headcount decides the price: $99 for one developer, or $690 for a team of up to ten, so take whichever is cheaper for your number.

**Optional policy, subject to change:** 50% off the first year for startups with fewer than 10 employees. The discount is granted once per company, and the year after is at the full price.

## 7. Additional licences

**Educational institution licence.** For schools and universities that teach Orca in accredited courses. It covers using the language and the reference implementation in labs and classrooms for enrolled students, material derived from the book for internal use, and a set number of instructors.

**Startup licence.** For companies with fewer than 10 employees. The same rights as the team licence, at half price for the first year, renewing at the full price.

**Internal corporate use licence.** For companies using Orca in their own tools, scripts and data pipelines without shipping it inside a product. It covers internal deployment on employees' machines and does not cover redistribution to customers.

**Translation licence.** For translating the book or the specification and publishing it in another language. It covers one edition in the agreed language, free or paid distribution as agreed, with attribution to TabShark.

**Republication licence.** For republishing the book in print or digital form, in whole or in part, or including it in a paid course or platform. It sets the edition, the format and the print run, requires attribution to TabShark, and allows no sublicensing without written permission.

## 8. Frequently asked questions

**Do I need a licence for a personal project?** No. Personal use is free; if you redistribute the implementation, keep the licence text intact.

**Who owns the programs I write in Orca?** You do. Their licence is your choice, and the language licence does not touch them.

**A company with three developers, what does it pay?** $99 per developer per year, or $690 for a team of up to ten. Take whichever is cheaper for your number.

**Is free university teaching licensed?** No, as long as it is non-commercial. An institution teaching it in an accredited course can take the educational licence if it wants formal support.

**A paid course on a platform or on YouTube?** Yes, a training licence at $249 per year.

**Does a paid course also need the book rights?** No. The training licence covers teaching and using the examples with attribution. Republishing the book or including it in the platform needs a separate agreement.

**Can I use the logo in a video or an article?** Yes, descriptively, in material about the language. Not in a product mark, domain name or account.

**Can I name my product "Orca"?** No, not without written permission. The name stays outside the licence.

**I am a small startup, is there a discount?** Yes, 50% off the first year under 10 employees. It is an optional policy and can change.

**Can I modify the reference implementation and redistribute it?** Yes for non-commercial use, provided you state the origin and the date of the change and keep the licence text intact.

**Can I build an independent implementation from the specification?** Yes for non-commercial use. Commercial use needs a licence.

**Can I translate the book for myself?** A personal translation is allowed. Publishing it in another language needs a translation licence.

**How is payment made?** After written approval; the invoice and the method are set in the licence itself. Nothing is paid before written approval.

**What happens if I use it commercially without a licence?** That breaches the licence, which terminates automatically on a breach (§3.1 clause 9), and we get in touch to settle the position or stop the use.

**Are the prices final?** The prices published here are the current ones and may change with notice. A written licence fixes the price for its term.

## 9. Notice

This document is a working draft: its texts are proposed models, the prices in it are approved by the Orca team before publishing and may change, and final approval is the Orca team's. For a large use or one with financial commitments, have a lawyer review it before signing.
