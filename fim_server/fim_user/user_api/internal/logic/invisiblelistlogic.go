package logic

import (
	"context"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"

	"github.com/zeromicro/go-zero/core/logx"
)

type InvisibleListLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewInvisibleListLogic(ctx context.Context, svcCtx *svc.ServiceContext) *InvisibleListLogic {
	return &InvisibleListLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *InvisibleListLogic) InvisibleList(req *types.InvisibleListRequest) (resp *types.InvisibleListResponse, err error) {
	var list []user_models.UserInvisibleModel
	err = l.svcCtx.DB.Where("user_id = ?", req.UserID).Find(&list).Error
	if err != nil {
		logx.Error(err)
		return nil, err
	}
	resp = &types.InvisibleListResponse{}
	for _, item := range list {
		var user user_models.UserModel
		l.svcCtx.DB.Select("id, nickname, avatar").Take(&user, item.InvisibleUserID)
		resp.List = append(resp.List, types.InvisibleInfo{
			InvisibleUserID: item.InvisibleUserID,
			Nickname:        user.Nickname,
			Avatar:          user.Avatar,
		})
	}
	return resp, nil
}
