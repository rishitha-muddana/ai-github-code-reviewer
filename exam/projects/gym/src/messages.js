export async function send(mailer, member, text) {
  await mailer.send({ to: member.email, text });
}

export async function tellClass(mailer, gymClass, text) {
  for (const member of gymClass.people) await send(mailer, member, text);
}
