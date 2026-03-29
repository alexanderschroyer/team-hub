export function guardianStatusLabel(status: string): string {
  if (status === "approved") return "Approved — Team hub access for this player";
  if (status === "pending") return "Waiting for coach approval";
  return status;
}
