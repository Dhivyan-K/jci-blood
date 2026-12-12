const redCellRecipientsByDonor = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

export function redCellCompatibility(donorGroup, recipientGroup) {
  const compatibleRecipients = redCellRecipientsByDonor[donorGroup];
  if (!compatibleRecipients || !redCellRecipientsByDonor[recipientGroup]) return 'Unverified';
  return compatibleRecipients.includes(recipientGroup) ? 'Compatible' : 'Incompatible';
}
