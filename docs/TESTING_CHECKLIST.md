# Manual test checklist

Use separate browser sessions or incognito windows for different accounts.

- [ ] Register a normal user with valid data.
- [ ] Confirm a duplicate email is rejected.
- [ ] Confirm a password shorter than 8 characters is rejected.
- [ ] Log in and log out successfully.
- [ ] Confirm an incorrect password shows a generic login error.
- [ ] Create an admin using `npm run seed:admin` and log in as admin.
- [ ] Confirm admin can create, edit and delete an event.
- [ ] Confirm a normal user cannot open `/events/admin/new` or post to admin routes.
- [ ] Register a user for an event and confirm remaining seats decrease by one.
- [ ] Attempt a second registration for the same event with the same user; it must not create a duplicate or permanently consume a seat.
- [ ] Cancel the registration and confirm remaining seats increase by one.
- [ ] Set an event to one remaining seat and try registering from two user sessions; only one should get the final seat.
- [ ] Confirm a full or past event cannot be registered for.
- [ ] Confirm user A cannot see or cancel user B's registrations.
- [ ] Confirm forms without a valid CSRF token are rejected.
- [ ] Confirm `.env` is ignored by Git (`git status --ignored`).
