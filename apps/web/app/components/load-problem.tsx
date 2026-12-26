export function LoadProblem({ message }: { message: string }) {
  return (
    <div role="alert" className="notice">
      <p>{message}</p>
      {/* An empty address is the current page, so this loads it again. */}
      <a href="">Try again</a>
    </div>
  );
}
