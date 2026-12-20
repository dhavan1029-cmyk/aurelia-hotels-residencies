import { HomePage } from '@/components/pages/hotel/HomePage';
import { prisma } from '@/lib/config/prisma';

// CRITICAL: Forces Next.js App Router to evaluate searchParams dynamically on every request
// export const dynamic = 'force-dynamic';

interface PageProps {
    searchParams: Promise<{ [key: string]: string | undefined }>;
}

export default async function Page({ searchParams }: PageProps) {
    const resolvedParams = await searchParams;

    return <HomePage searchParams={Promise.resolve(resolvedParams)} />;
}
