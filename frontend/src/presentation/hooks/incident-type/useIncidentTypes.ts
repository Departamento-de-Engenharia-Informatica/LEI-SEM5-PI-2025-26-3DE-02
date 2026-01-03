import { useState, useEffect } from 'react';
import { incidentTypeContainer } from '../../../infrastructure/incident-type/di/incidentTypeContainer';
import {
    IncidentType,
    CreateIncidentTypeData,
    UpdateIncidentTypeData,
    IncidentSeverity
} from '../../../domain/incident-type/entities/IncidentType';
import { IncidentTypeQuery } from '../../../domain/incident-type/repositories/IIncidentTypeRepository';

export function useIncidentTypes(query?: IncidentTypeQuery) {
    const [incidentTypes, setIncidentTypes] = useState<IncidentType[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchIncidentTypes = async () => {
        try {
            setLoading(true);
            setError(null);
            const repository = incidentTypeContainer.repository;
            const data = query ? await repository.query(query) : await repository.getAll();
            setIncidentTypes(data);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Failed to fetch incident types');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIncidentTypes();
    }, [query?.parentId, query?.isActive, query?.search, query?.severity]);

    return { incidentTypes, loading, error, refetch: fetchIncidentTypes };
}

export function useIncidentType(id?: string) {
    const [incidentType, setIncidentType] = useState<IncidentType | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        const fetchIncidentType = async () => {
            try {
                setLoading(true);
                setError(null);
                const repository = incidentTypeContainer.repository;
                const data = await repository.getById(id);
                setIncidentType(data);
            } catch (err: any) {
                setError(err.response?.data?.error || err.message || 'Failed to fetch incident type');
            } finally {
                setLoading(false);
            }
        };

        fetchIncidentType();
    }, [id]);

    return { incidentType, loading, error };
}

export function useIncidentTypeHierarchy() {
    const [hierarchy, setHierarchy] = useState<IncidentType[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchHierarchy = async () => {
        try {
            setLoading(true);
            setError(null);
            const repository = incidentTypeContainer.repository;
            const data = await repository.getHierarchy();
            setHierarchy(data);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Failed to fetch hierarchy');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHierarchy();
    }, []);

    return { hierarchy, loading, error, refetch: fetchHierarchy };
}

export function useCreateIncidentType() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const create = async (data: CreateIncidentTypeData): Promise<IncidentType | null> => {
        try {
            setLoading(true);
            setError(null);
            const repository = incidentTypeContainer.repository;
            const result = await repository.create(data);
            return result;
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || err.message || 'Failed to create incident type';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return { create, loading, error };
}

export function useUpdateIncidentType() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const update = async (id: string, data: UpdateIncidentTypeData): Promise<IncidentType | null> => {
        try {
            setLoading(true);
            setError(null);
            const repository = incidentTypeContainer.repository;
            const result = await repository.update(id, data);
            return result;
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || err.message || 'Failed to update incident type';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return { update, loading, error };
}

export function useDeleteIncidentType() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const deleteIncidentType = async (id: string): Promise<void> => {
        try {
            setLoading(true);
            setError(null);
            const repository = incidentTypeContainer.repository;
            await repository.delete(id);
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || err.message || 'Failed to delete incident type';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return { deleteIncidentType, loading, error };
}

export function useNextIncidentTypeCode() {
    const [code, setCode] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchNextCode = async () => {
        try {
            setLoading(true);
            setError(null);
            const repository = incidentTypeContainer.repository;
            const nextCode = await repository.getNextCode();
            setCode(nextCode);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Failed to fetch next code');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNextCode();
    }, []);

    return { code, loading, error, refetch: fetchNextCode };
}

