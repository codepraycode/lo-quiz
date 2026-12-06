/** Creates a dashboard admin: an Auth user plus its `admin_profile` row (spec §6.2). */
export async function createAdmin(
    project: { url: string; secretKey: string },
    admin: { email: string; password: string; name: string },
): Promise<void> {
    async function post(path: string, body: unknown): Promise<unknown> {
        const response = await fetch(new URL(path, project.url), {
            method: "POST",
            headers: {
                apikey: project.secretKey,
                "Content-Type": "application/json",
                Prefer: "return=representation",
            },
            body: JSON.stringify(body),
        });
        if (!response.ok) {
            throw new Error(`${path} failed (${response.status}): ${await response.text()}`);
        }
        return response.json();
    }

    const user = (await post("/auth/v1/admin/users", {
        email: admin.email,
        password: admin.password,
        email_confirm: true,
    })) as { id: string };
    await post("/rest/v1/admin_profile", { user_id: user.id, name: admin.name });
}
