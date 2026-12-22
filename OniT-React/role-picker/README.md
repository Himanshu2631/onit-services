# OniT role picker

Copy this folder into src/role-picker. In LoginHub.jsx keep the existing page shell and replace only its welcome title, duplicate logo, role cards and warning with RolePicker.

```jsx
import RolePicker from './role-picker/RolePicker.jsx'
```

Adjust the import path for your folder structure. The default component <RolePicker /> uses the existing /login/customer, /login/client, /login/oem and /login/provider routes. If your existing chooser carries validated booking parameters, preserve the same route builder via <RolePicker loginPath={existingRoleLink} />. It receives the role ID and returns a React Router destination. Preserve the existing validated customer service, PIN and provider context only for the customer route.

The card and Continue open the login route. Try a demo opens a fictional local example with no account or store writes. Replace example content in roles.js as needed. The original login form and dashboard demo buttons stay intact. No dependencies beyond React and react-router-dom.

Before shipping verify at 320, 390, 768 and 1440px. Check the four routes, booking handoff, dialog focus, Escape and back navigation. This component was built separately from the latest local source.
