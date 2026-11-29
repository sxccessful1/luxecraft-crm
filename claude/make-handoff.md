# Make scenario handoff: "LuxeCraft Speed to Lead"

For whoever runs LuxeCraft's Meta ads and looks after this Make scenario.

## What it does

One Meta lead form → one Make scenario → three steps that each run on their own
(a router; if one step fails, the other two still run, and the failure is skipped so
it never counts toward Make switching the scenario off):

| Step | What it does |
|---|---|
| **New Meta lead** | Trigger. Fires instantly for every new lead on the LuxeCraft Page's forms. |
| **Text the lead (Quo)** | Texts the lead from LuxeCraft's Quo number (732) 936-7873. |
| **Alert Ryan (Quo)** | Texts Ryan's cell: name, phone, vehicle, timeline, zip, time. |
| **Send to LuxeCraft CRM** | Adds the lead to Ryan's CRM pipeline as a "New Lead". |

## Form questions the scenario reads

The steps read these fields from the lead form:

- `full_name`, `phone_number`, `email`, `zip_code`: standard Meta fields
- `vehicle_year,_make,_and_model?`: custom question "Vehicle year, make, and model?"
- `how_soon_do_you_want_this_done?`: custom question "How soon do you want this done?"

**If you build a new form with different questions**, open the *Alert Ryan* and
*Send to LuxeCraft CRM* steps and re-map those two custom fields to the new questions.
Everything else keeps working. A missing field just comes through blank.

## The CRM step: don't change these

- URL: `https://luxecraft-crm.vercel.app/api/intake/meta` (POST, form fields)
- Header `Authorization: Bearer <secret>`. The secret is already filled in. **Don't share,
  screenshot or copy it anywhere.** If it's ever exposed, tell Ryan so it can be replaced.
- Field names it sends: `lead_id`, `created_time`, `full_name`, `phone`, `email`,
  `vehicle`, `timeline`, `zip`. Keep the names on the left as they are; you can change
  what each one is mapped to.
- The CRM ignores repeats of the same lead, matches returning customers by phone/email,
  and never texts anyone.

## Testing

Use Meta's **Lead Ads Testing Tool** → **Preview form**, and type **your own name and
your own phone number**. Never use **"Create lead"**: it fills in placeholder data, and
the scenario will try to text whatever number is in the lead. Tell Ryan after a test
so the test lead can be removed from the CRM.

## Changing the auto-text wording

Fine to edit in *Text the lead (Quo)*. Keep it honest: no booking links, no promised
dates, no fake deadlines.
