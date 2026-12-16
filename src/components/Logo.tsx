// export default function Logo() {
//   return <img src="/logo.png" alt="DineFlow: Eat, Relax, Enjoy" className="h-12 w-auto sm:h-14" />
// }
export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <img src="/logo.png" alt="" className="h-12 w-auto sm:h-14" />
      <span className="font-serif text-2xl font-bold text-white">
        Dine<span className="text-orange-500">Flow</span>
      </span>
    </span>
  )
}