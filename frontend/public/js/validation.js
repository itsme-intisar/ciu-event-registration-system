// Browser-side form validation
// This complements server-side validation.

document.addEventListener('DOMContentLoaded', () => {

  // Select all forms that need validation
  const forms = document.querySelectorAll('form[data-validate]');

  forms.forEach(form => {

    form.addEventListener('submit', event => {

      // Check whether all required fields are valid
      if (!form.checkValidity()) {

        // Stop form submission
        event.preventDefault();

        // Display browser validation messages
        form.reportValidity();

        return;
      }

    });

  });

});