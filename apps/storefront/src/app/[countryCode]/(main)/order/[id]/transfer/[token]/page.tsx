import { Heading, Text } from "@modules/common/components/ui"
import TransferActions from "@modules/order/components/transfer-actions"
import TransferImage from "@modules/order/components/transfer-image"

export default async function TransferPage({
  params,
}: {
  params: Promise<{ id: string; token: string }>
}) {
  const { id, token } = await params

  return (
    <div className="flex flex-col gap-y-4 items-start w-2/5 mx-auto mt-10 mb-20">
      <TransferImage />
      <div className="flex flex-col gap-y-6">
        <Heading level="h1" className="text-xl text-zinc-900">
          בקשת העברה להזמנה {id}
        </Heading>
        <Text className="text-zinc-600">
          קיבלת בקשה להעביר את הבעלות על ההזמנה שלך ({id}). אם הבקשה מקובלת עליך, אפשר לאשר את ההעברה בכפתור למטה.
        </Text>
        <div className="w-full h-px bg-zinc-200" />
        <Text className="text-zinc-600">
          אם תאשרו, הבעלים החדשים יקבלו את כל ההרשאות והאחריות על ההזמנה.
        </Text>
        <Text className="text-zinc-600">
          אם אינכם מזהים את הבקשה או רוצים להשאיר את ההזמנה אצלכם, אין צורך לעשות דבר.
        </Text>
        <div className="w-full h-px bg-zinc-200" />
        <TransferActions id={id} token={token} />
      </div>
    </div>
  )
}
