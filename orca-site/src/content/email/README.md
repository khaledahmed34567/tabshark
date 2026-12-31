# Orca email templates

Four templates, two kinds, two languages. HTML is table-based with inline
styles only, no external images, plus a plain-text version of each.

- `report-alert.ar.html` / `report-alert.ar.txt` - to the owner when a new security report arrives
- `report-alert.en.html` / `report-alert.en.txt`
- `report-reply.ar.html` / `report-reply.ar.txt` - automatic reply to the reporter
- `report-reply.en.html` / `report-reply.en.txt`

Placeholders use `{{name}}` and are filled by the sender:
`{{id}}` `{{kind}}` `{{severity}}` `{{url}}` `{{first_lines}}` `{{when}}` `{{days}}`

The automatic reply is NOT sent until the owner approves its wording.
