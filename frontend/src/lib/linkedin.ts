export function buildLinkedInAddCertUrl({
  name,
  certUrl,
  certId,
  issuedAt,
}: {
  name: string;
  certUrl: string;
  certId?: string;
  issuedAt?: string;
}): string {
  const dt = issuedAt ? new Date(issuedAt) : new Date();
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name,
    organizationName: "PasheAchi",
    issueYear: String(dt.getFullYear()),
    issueMonth: String(dt.getMonth() + 1),
    certUrl,
  });
  if (certId) {
    params.set("certId", certId);
  }
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function buildLinkedInShareUrl(url: string): string {
  const params = new URLSearchParams({ url });
  return `https://www.linkedin.com/sharing/share-offsite/?${params.toString()}`;
}
