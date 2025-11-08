import { useEffect } from "react";
import {useForm, SubmitHandler} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Form, FormControl, FormField, FormItem, FormLabel, FormMessage} from "@/components/ui/form";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {useToast} from "@/hooks/use-toast";
import {vesselTypeService, VesselType} from "@/services/vesselTypeService";
import {LoadingSpinner} from "@/components/ui/loading-spinner";

const vesselTypeSchema = z.object({
    name: z.string().min(1, "Vessel type name is required").max(100, "Name must be at most 100 characters"),
    description: z.string().min(1, "Vessel type description is required").max(100, "Description must be at most 100 characters"),
    capacity: z.coerce.number().min(1, "Capacity must be at least 1"),
    length: z.coerce.number().min(0.01, "Length must be at least 1"),
    beam: z.coerce.number().min(0.01, "Beam must be at least 1"),
    draft: z.coerce.number().min(0.01, "Draft must be at least 1"),
    maxNumberOfRows: z.coerce.number().min(1, "Number of rows must be at least 1"),
    maxNumberOfBays: z.coerce.number().min(1, "Number of bays must be at least 1"),
    maxNumberOfTiers: z.coerce.number().min(1, "Number of tiers must be at least 1"),
});

type VesselTypeFormValues = z.infer<typeof vesselTypeSchema>;

interface VesselTypeFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    vesselType?: VesselType | null;
}

export function VesselTypeFormDialog({open, onOpenChange, vesselType}:
                                     VesselTypeFormDialogProps) {
    const {toast} = useToast();

    const queryClient = useQueryClient();

    const form = useForm<VesselTypeFormValues>({
        resolver: zodResolver(vesselTypeSchema),
        defaultValues: {
            name: "",
            description: "",
            capacity: 0,
            length: 0,
            beam: 0,
            draft: 0,
            maxNumberOfRows: 0,
            maxNumberOfBays: 0,
            maxNumberOfTiers: 0,
        },
    });

    const { isSubmitting: isFormProcessing } = form.formState;

    useEffect(() => {
        if (vesselType) {
            form.reset(vesselType);
        } else {
            form.reset({
                name: "",
                description: "",
                capacity: 0,
                length: 0,
                beam: 0,
                draft: 0,
                maxNumberOfRows: 0,
                maxNumberOfBays: 0,
                maxNumberOfTiers: 0,
            });
        }
    }, [vesselType, form, open]);

    const mutation = useMutation({
        mutationFn: (data: VesselTypeFormValues) => {
            if (vesselType?.id) {
                return vesselTypeService.update({ ...data, id: vesselType.id });
            }
            return vesselTypeService.create(data);
        },
        onSuccess: async (_savedData, variables) => {
            toast({
                title: `✅ Vessel Type ${vesselType ? 'updated' : 'created'}`,
                description: `${variables.name} was successfully saved.`,
                variant: "default",
                duration: 2000,
                className: "bg-green-50 border-green-200",
            });
            await queryClient.invalidateQueries({ queryKey: ["vesselTypes"] });
            onOpenChange(false);
            form.reset();
        },
        onError: (error: any) => {
            let errorMessage = "An unexpected error occurred";
            if (error?.response?.data?.message) { errorMessage = error.response.data.message; }
            else if (error?.response?.data?.detail) { errorMessage = error.response.data.detail; }
            else if (error?.response?.data?.errors) { errorMessage = Object.values(error.response.data.errors).join(", "); }
            else if (error?.message) { errorMessage = error.message; }

            toast({
                title: "❌ Error",
                description: errorMessage,
                variant: "destructive",
                duration: 3000,
            });
        }
    });

    const onSubmit: SubmitHandler<VesselTypeFormValues> = (data) => {
        mutation.mutate(data);
    };

    const isSubmitting = mutation.isPending || isFormProcessing;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl bg-white p-6 rounded-xl shadow-2xl">
                <DialogHeader>
                    <DialogTitle>{vesselType ? "Edit Vessel Type" : "Create Vessel Type"}</DialogTitle>
                    <DialogDescription>
                        {vesselType ? "Update vessel type details" : "Enter details to register a new vessel type"}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Name *</FormLabel>
                                        <FormControl>
                                            <Input {...field} disabled={isSubmitting}/>
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="description"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Description *</FormLabel>
                                        <FormControl>
                                            <Input {...field} disabled={isSubmitting}/>
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField name="capacity" render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Capacity (TEU) *</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                type="number"
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField name="length" render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Length (m) *</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                type="number"
                                                step="0.01"
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField name="beam" render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Beam (m) *</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                type="number"
                                                step="0.01"
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField name="draft" render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Draft (m) *</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                type="number"
                                                step="0.01"
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField name="maxNumberOfRows" render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Number of Rows *</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                type="number"
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField name="maxNumberOfBays" render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Number of Bays *</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                type="number"
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />

                            <FormField name="maxNumberOfTiers" render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Number of Tiers *</FormLabel>
                                        <FormControl>
                                            <Input
                                                {...field}
                                                type="number"
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}
                                    disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}
                                    className="gap-2 bg-blue-600 text-white hover:bg-primary/90">
                                {isSubmitting ? (
                                    <LoadingSpinner text={vesselType ? "Updating..." : "Creating..."}/>
                                ) : (
                                    vesselType ? "Save Changes" : "Create Type"
                                )}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}