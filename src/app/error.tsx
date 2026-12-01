"use client"

import { Button } from "@/components/ui/button"

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink px-6 text-paper">
      <div className="max-w-md text-center">
        <p className="font-mincho text-5xl text-[#e23b2f]">測</p>
        <h1 className="mt-3 font-mincho text-3xl">這一輪沒有連上公開網</h1>
        <p className="mt-2 text-sm leading-relaxed text-paper/65">
          氣象廳的觀測、地震或警報饋流暫時沒有回應。畫面不會改用假資料。
        </p>
        <Button type="button" className="mt-5" onClick={() => reset()}>
          再試一次
        </Button>
      </div>
    </div>
  )
}
