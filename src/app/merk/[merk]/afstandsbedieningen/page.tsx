import MakeCategoryPage, { makeCategoryMetadata } from '@/components/webshop/MakeCategoryPage';

export const revalidate = 3600;

type Props = { params: Promise<{ merk: string }> };

export const generateMetadata = async ({ params }: Props) => makeCategoryMetadata((await params).merk, 'afstandsbedieningen');

export default async function Page({ params }: Props) {
  return <MakeCategoryPage merk={(await params).merk} category="afstandsbedieningen" />;
}
