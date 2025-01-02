import Button from "../../components/Button";
import { Input } from "../../components/Input";
import SliderCircles from "../../components/SliderCircles";
import { useEffect, useState } from "react";
import { API } from "../../lib/services/api";
import { useUserStore } from "../../stores/use-user-store";
import { formatPhoneNumber } from "../../lib/formatPhoneNumber";
import { countries } from "../../models/Audience/constants";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FreeTrialRequest } from "../../models/FreeTrialRequest";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router";

export const FreeTrial = () => {
    const navigate = useNavigate();
    const { _id: userId, name, setUser } = useUserStore();
    const freeTrial = useQuery({
        queryKey: ["free-trials"],
        queryFn: () => API.getFreeTrials(),
    })

    const request = useMutation({
        mutationKey: ["request-free-trial"],
        mutationFn: (body: FreeTrialRequest) => API.requestFreeTrial(body),
        onSuccess: () => {
            navigate("/free-trial/success")
        },
        onError: () => {
            toast.error("Something went wrong when requesting free trial. Please contact support")
        }
    })

    const [form, setForm] = useState<FreeTrialRequest>({
        name: "",
        phone: "",
        jobTitle: "",
        companyName: "",
        country: "US",
        solutionOfInterest: "",
    });

    useEffect(() => {
        if (name) {
            setForm((prev) => ({
                ...prev,
                name,
            }));
        }
    }, [name]);

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.name === "phone") {
            setForm((prev) => ({
                ...prev,
                phone: formatPhoneNumber(event.target.value),
            }));

            return;
        }

        setForm((prev) => ({
            ...prev,
            [event.target.name]: event.target.value,
        }));
    };

    const handleRequestFreeTrial = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        const response = await API.updateUserById(userId, {
            ...form,
        });
        setUser(response);

        request.mutate(form);
    };

    useEffect(() => {
        // TODO: Check when no trial too
        if (freeTrial.isSuccess && freeTrial.data) {
            if (freeTrial.data.status === "PENDING") {
                navigate("/free-trial/success")
            }

            if (freeTrial.data.status === "REJECTED") {
                navigate("/free-trial/denied")
            }

            if (freeTrial.data.status === "APPROVED") {
                navigate("/chat")
            }
        }
    }, [freeTrial.isSuccess, freeTrial.data, navigate])

    if (freeTrial.isLoading) {
        return (
            <div className="grid place-items-center py-8">
                <Loader2 className="text-royal animate-spin" size={48} />
            </div>
        );
    }

    if (freeTrial.isSuccess && freeTrial.data && (freeTrial.data.status === "PENDING" || freeTrial.data.status === "REJECTED")) {
        return null
    }

    return (
        <div className="max-w-md mx-auto">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-h3 sb text-gray-900">Request Free Trial</h1>
                <SliderCircles count={3} active={2} />
            </div>
            <p className="text-p mb-8">
                Let&apos;s start with some information that we need about you and your
                career
            </p>

            <form
                className="grid grid-cols-2 gap-4 w-full"
                onSubmit={handleRequestFreeTrial}
            >
                {/* NAME */}
                <label className="flex flex-col gap-2">
                    <span className="text-small">Name</span>
                    <Input
                        type="text"
                        name="name"
                        minLength={3}
                        placeholder="Type here"
                        value={form.name || ""}
                        onChange={handleInputChange}
                        required
                    />
                </label>

                {/* PHONE NUMBER */}
                <label className="flex flex-col gap-2">
                    <span className="text-small">Phone Number</span>
                    <Input
                        type="text"
                        name="phone"
                        placeholder="Type here"
                        value={form.phone || ""}
                        onChange={handleInputChange}
                        minLength={10}
                        required
                    />
                </label>

                {/* Job title */}
                <label className="flex flex-col gap-2">
                    <span className="text-small">Job Title</span>
                    <Input
                        type="text"
                        name="jobTitle"
                        placeholder="Type here"
                        value={form.jobTitle || ""}
                        onChange={handleInputChange}
                        required
                        minLength={3}
                    />
                </label>

                {/* Company name */}
                <label className="flex flex-col gap-2">
                    <span className="text-small">Company Name</span>
                    <Input
                        type="text"
                        name="companyName"
                        placeholder="Type here"
                        value={form.companyName || ""}
                        onChange={handleInputChange}
                        required
                    />
                </label>

                {/* Country */}
                <label className="flex flex-col gap-2">
                    <span className="text-small">Country</span>
                    <select
                        className="input"
                        name="country"
                        value={form.country || ""}
                        onChange={(event) => {
                            setForm((prev) => ({
                                ...prev,
                                country: event.target.value,
                            }));
                        }}
                        required
                    >
                        {countries
                            .filter((v) => v !== "Global")
                            .map((country) => (
                                <option key={country} value={country}>
                                    {country}
                                </option>
                            ))}
                    </select>
                </label>

                {/* Solution of interest */}
                <label className="flex flex-col gap-2">
                    <span className="text-small">Solution of Interest</span>
                    <Input
                        type="text"
                        name="solutionOfInterest"
                        placeholder="Type here"
                        value={form.solutionOfInterest || ""}
                        onChange={handleInputChange}
                        required
                    />
                </label>

                <div className="space-y-4 sm:col-span-2">
                    <Button type="submit" loading={request.isPending} className="w-full">
                        Request Free Trial
                    </Button>
                </div>
            </form>
        </div>
    );
};
