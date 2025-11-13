export const queueInviteEmail = async ({ email, name, companyName, role }) => {
  // TODO: Integrate with real email provider.
  // Mock implementation logs to console for now.
  if (process.env.NODE_ENV !== 'test') {
    console.info(`Invite email queued for ${email} to join ${companyName} as ${role}`);
  }
};