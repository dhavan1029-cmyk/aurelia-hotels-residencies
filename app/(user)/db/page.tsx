import { prisma } from "@/lib/config/prisma";

export default async function Page() {
    const booking = await prisma.booking.findMany({
        include: {
            user: true,
            roomUnit: true,
            accommodationCategory: true,
            assignedMajordomo: true,
            folio: true,
            lineItems: true,
            sanctuary: true,
        },
    })

    return <pre>{JSON.stringify(booking, null, 2)}</pre>
}