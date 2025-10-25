namespace Infrastructure;

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Domain.Shared;
using Microsoft.EntityFrameworkCore;

public class BaseRepository<TEntity,TEntityId> : IRepository<TEntity,TEntityId>
    where TEntity : Entity<TEntityId>
    where TEntityId : EntityId
{
    private readonly DbSet<TEntity> _objs;
        
    public BaseRepository(DbSet<TEntity> objs)
    {
        this._objs = objs ?? throw new ArgumentNullException(nameof(objs));
        
    }
    
    protected virtual IQueryable<TEntity> ApplyIncludes(IQueryable<TEntity> query)
    {
        return query;
    }

    // Allow derived repositories to access the underlying DbSet and a query pre-applied with includes
    protected DbSet<TEntity> DbSet => _objs;

    protected IQueryable<TEntity> Query()
    {
        return ApplyIncludes(_objs);
    }
    
    public async Task<List<TEntity>> GetAllAsync()
    {
        return await ApplyIncludes(_objs).ToListAsync();
    }
        
    public virtual async Task<TEntity?> GetByIdAsync(TEntityId id)
    {
        return await ApplyIncludes(_objs)
            .Where(x => id.Equals(x.Id))
            .FirstOrDefaultAsync();
    }
    public async Task<List<TEntity>> GetByIdsAsync(List<TEntityId> ids)
    {
        return await ApplyIncludes(_objs)
            .Where(x => ids.Contains(x.Id))
            .ToListAsync();
    }
    public async Task<TEntity> AddAsync(TEntity obj)
    {
        var ret = await this._objs.AddAsync(obj);
        return ret.Entity;
    }

    public void Remove(TEntity obj)
    {
        this._objs.Remove(obj);
    }
}