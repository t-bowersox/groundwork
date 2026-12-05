// Import only what this page uses; the import map in index.html resolves these names.
import 'groundwork/tabs';
import 'groundwork/header';
import { focusFirstInvalid } from 'groundwork/fields';

const profile = document.getElementById('profile');
profile.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!profile.checkValidity()) {
    focusFirstInvalid(profile);
    return;
  }
  // Send the form with fetch() here, then announce the result in a role="status" element.
});
