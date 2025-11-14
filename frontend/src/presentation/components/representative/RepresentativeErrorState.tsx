interface RepresentativeErrorStateProps {
  error?: Error | null;
}

export function RepresentativeErrorState({ error }: RepresentativeErrorStateProps) {
  return (
    <div className="flex h-screen w-full items-center justify-center rounded-md border border-destructive bg-red-50 p-4 text-center text-destructive">
      <div>
        <p className="font-semibold">An error occurred while fetching data.</p>
        {error && <p className="text-sm mt-2">{error.message}</p>}
        <p className="text-sm mt-2">Please try again later.</p>
      </div>
    </div>
  );
}

